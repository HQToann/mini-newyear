# Tài liệu Thiết kế & Triển khai Hệ thống Web Chúc Tết (Tet Greeting Card)

## 1. Tổng quan Dự án

* **Mục tiêu:** Xây dựng nền tảng tạo và gửi thiệp chúc Tết trực tuyến không cần đăng nhập (giảm tối đa rào cản người dùng), cho phép trang trí bằng theme, charm, sticker, nhạc Tết có sẵn và chia sẻ nhanh qua liên kết hoặc Zalo.
* **Đặc thù hệ thống:**
  * **90% lưu lượng từ thiết bị di động** (đặc biệt là trình duyệt tích hợp trong Zalo — Zalo WebView và iOS Safari).
  * **Mô hình truy cập:** Ghi 1 lần, đọc nhiều lần (Read-heavy).
  * **Lưu lượng đột biến (Traffic Spike):** Tăng vọt vào đêm Giao thừa và các ngày mùng 1–3 Tết.

## 2. Kiến trúc Công nghệ (Tech Stack)

| Tầng hệ thống | Công nghệ & Thư viện sử dụng | Vai trò & Lý do lựa chọn |
| :--- | :--- | :--- |
| **Frontend** | **Next.js (App Router) + Tailwind CSS** | Hỗ trợ SSR tạo thẻ Open Graph (OG Meta) động cho Zalo; Tailwind tối ưu thiết kế Mobile-First. |
| **Tương tác & Hiệu ứng** | **Framer Motion** + **Konva.js** *(tùy chọn)* | Framer Motion tạo hiệu ứng mở phong bì/hoa rơi mượt mà (GPU-accelerated). Dùng Konva.js nếu cần kéo-thả tự do trên canvas. |
| **Chia sẻ & Tích hợp** | **Zalo Share SDK** + **Web Share API** | Mở nhanh cửa sổ chọn người nhận trên Zalo, kết hợp nút Sao chép liên kết dự phòng. |
| **Backend** | **Python Django + Django REST Framework (DRF)** | Ổn định, bảo mật mặc định tốt, phát triển nhanh, dễ tổ chức kiến trúc phân tầng. |
| **Thư viện Bảo mật & Tiện ích** | **`nh3`** *(hoặc `bleach`)*, **`nanoid`** *(hoặc `shortuuid`)*, **`django-cors-headers`** | Lọc thẻ HTML/Script chống XSS, sinh mã URL ngẫu nhiên chống dò quét thiệp, kiểm soát CORS chặt chẽ. |
| **Database** | **PostgreSQL** | Lưu trữ dữ liệu quan hệ kết hợp cột `JSONB` cho cấu hình trang trí thiệp linh hoạt. |
| **Cache & Throttle** | **Redis** | Lưu cache nội dung thiệp (giảm tải DB) và bộ đếm Rate Limit cho DRF. |
| **Lưu trữ Media** | **Cloudflare R2** *(hoặc **Azure Blob Storage**)* | Chứa file tĩnh (ảnh theme WebP, sticker SVG/WebP, nhạc MP3). Tuyệt đối không phục vụ media qua Django. |
| **Hạ tầng & Deploy** | **Docker + Azure Container Apps** *(hoặc **Azure App Service**)* **+ Cloudflare** | Đóng gói đồng nhất bằng Docker; Azure Container Apps tự động scale ngang khi quá tải; Cloudflare làm CDN, WAF và chống bot (Turnstile). |
| **Kiểm thử chịu tải** | **k6** *(hoặc **Locust**)* | Giả lập hàng nghìn người dùng truy cập đồng thời trước khi mở hệ thống dịp Tết. |

## 3. Cấu trúc Dự án & Phân tầng Backend (Django)

### 3.1. Cấu trúc Thư mục Tổng thể (Root Structure)

Dự án bắt buộc duy trì cấu trúc chuẩn sau để quản lý tài liệu, biến môi trường và mã nguồn sạch sẽ:

```text
mini-newyear/
├── .docs/
│   └── tet_greeting_card_blueprint.md
├── .env
├── .env.example
├── .gitignore
├── docker-compose.yml                      # Chỉ 4 service: postgres, redis, backend, frontend
│
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── manage.py
│   ├── config/
│   │   ├── settings.py                     # Gom gọn 1 file, đọc cấu hình từ .env
│   │   ├── urls.py                         # Route /api/v1/health/, /assets/, /cards/
│   │   └── wsgi.py
│   ├── core/
│   │   ├── throttling.py                   # Lấy Client IP chuẩn + AnonRateThrottle
│   │   └── turnstile.py                    # Verify token Cloudflare Turnstile
│   └── apps/
│       ├── assets/
│       │   ├── models.py                   # Theme, Sticker, MusicTrack
│       │   ├── serializers.py
│       │   ├── services.py                 # Đọc catalog + cache Redis 24h
│       │   ├── views.py
│       │   ├── urls.py
│       │   └── management/commands/
│       │       └── seed_assets.py          # Nạp nhanh dữ liệu mẫu để chạy local
│       └── cards/
│           ├── models.py                   # Bảng Card (id, slug, design_config JSONB, ...)
│           ├── serializers.py              # Parse JSON & validate cơ bản
│           ├── validators.py               # Lọc XSS (nh3), kiểm tra asset/tọa độ %/số sticker
│           ├── services.py                 # Tạo slug NanoID, lưu DB, đọc/cache Redis, tăng view
│           ├── views.py                    # API mỏng: nhận Request -> gọi Service -> trả Response
│           ├── urls.py
│           └── tests.py
│
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── next.config.ts                      # Proxy /api/v1/* -> backend:8000 ở local
    ├── tailwind.config.ts
    ├── tsconfig.json
    ├── public/assets/                      # Asset mẫu nhẹ phục vụ local trước khi lên R2/Blob
    └── src/
        ├── app/
        │   ├── layout.tsx                  # Font tiếng Việt, viewport-fit=cover
        │   ├── page.tsx                    # Trang chủ / tạo thiệp nhanh
        │   ├── create/page.tsx             # Trang Editor tạo thiệp
        │   └── c/[slug]/page.tsx           # SSR Viewer + generateMetadata() cho Zalo OG
        ├── components/
        │   ├── CardCanvas.tsx              # Khung thiệp 3:4, hiển thị nền, lời chúc & sticker %
        │   ├── EnvelopeIntro.tsx           # Màn hình phong bì đóng + nút "Mở thiệp" bật nhạc
        │   ├── EditorPanel.tsx             # Thanh công cụ chọn theme, nhạc, sticker, lời chúc
        │   └── ShareModal.tsx              # Chia sẻ Zalo / Web Share API / Copy Link
        ├── lib/
        │   ├── api.ts                      # Gọi API (tách SSR internal URL và Browser URL)
        │   └── constants.ts                # Whitelist font, bảng màu, cấu hình giới hạn
        └── types/
            └── card.ts                     # Kiểu dữ liệu TypeScript cho Card & design_config
```

### 3.2. Kiến trúc Phân tầng Backend (Service Layer)

Áp dụng mô hình **Service Layer** để tách biệt hoàn toàn logic xử lý, kiểm tra dữ liệu và tầng giao tiếp API.

```text
backend/
├── config/                  # Cấu hình chung Django (settings, urls, wsgi/asgi)
├── apps/
│   ├── assets/              # Quản lý danh mục Theme, Sticker, Charm, Nhạc Tết
│   │   ├── models.py
│   │   ├── services.py
│   │   └── views.py
│   └── cards/               # Nghiệp vụ chính: Tạo & Xem thiệp
│       ├── models.py        # Định nghĩa bảng Card
│       ├── serializers.py   # Parse JSON & validate kiểu dữ liệu cơ bản
│       ├── validators.py    # Validate nghiệp vụ, kiểm tra asset hợp lệ, lọc XSS
│       ├── services.py      # Logic tạo slug, lưu DB, quản lý cache Redis
│       ├── selectors.py     # Truy vấn đọc dữ liệu (có thể gộp vào services.py)
│       ├── views.py         # Tầng API mỏng: nhận Request -> gọi Service -> trả Response
│       └── urls.py
├── core/                    # Middleware, custom throttling, Cloudflare Turnstile verify
├── Dockerfile
└── requirements.txt
```

### Nguyên tắc trách nhiệm từng file

* `views.py`: Không chứa logic nghiệp vụ hay truy vấn ORM trực tiếp. Chỉ xác thực input qua Serializer/Validator, gọi hàm từ `services.py` và định dạng HTTP Response.
* `validators.py`: Làm sạch chuỗi bằng thư viện `nh3` (hoặc `bleach`) để chống XSS, kiểm tra độ dài lời chúc, kiểm tra `theme_id` / `music_id` / `sticker_id` có nằm trong danh sách hợp lệ, giới hạn số lượng sticker tối đa (ví dụ: tối đa 15 sticker/thiệp).
* `services.py`: Sinh mã `slug` ngẫu nhiên không trùng (dùng `nanoid` hoặc `shortuuid`), thực hiện transaction lưu DB, tăng lượt xem, ghi/xóa cache trên Redis.

## 4. Thiết kế Cơ sở dữ liệu (PostgreSQL)

### Bảng `cards`

| Cột | Kiểu dữ liệu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `BIGSERIAL` | Khóa chính (Primary Key) nội bộ, **không lộ ra ngoài API**. |
| `slug` | `VARCHAR(12)` | `UNIQUE`, `INDEX`. Dùng NanoID / ShortUUID (vd: `x9K2mP8qL1`) làm đường dẫn công khai `/c/{slug}` để bảo mật quyền riêng tư. |
| `sender_name` | `VARCHAR(60)` | Tên người gửi (đã lọc HTML). |
| `receiver_name` | `VARCHAR(60)` | Tên người nhận (đã lọc HTML). |
| `message` | `TEXT` | Lời chúc (tối đa 500–1000 ký tự, đã lọc HTML). |
| `design_config` | `JSONB` | Lưu cấu hình theme, nhạc, font chữ và danh sách sticker theo tọa độ `%`. |
| `view_count` | `INTEGER` | Mặc định `0`, đếm lượt mở thiệp. |
| `created_at` | `TIMESTAMPTZ` | Thời điểm tạo (dùng cho cronjob tự động dọn dẹp sau 90 ngày). |

### Cấu trúc chuẩn của cột `design_config` (JSONB)

Lưu toàn bộ tọa độ theo tỷ lệ phần trăm (`0` đến `100`) — tuyệt đối không lưu theo `px` — để đảm bảo hiển thị đồng nhất trên mọi kích thước màn hình từ 375px đến 1920px.

```json
{
  "theme_id": "tet_do_truyen_thong",
  "music_id": "ngay_xuan_long_phung_sum_vay",
  "font_family": "playfair_display",
  "text_color": "#FFF5E1",
  "stickers": [
    {
      "id": "stk_hoa_dao_01",
      "x": 15.5,
      "y": 20.0,
      "scale": 1.2,
      "rotation": -15
    },
    {
      "id": "charm_li_xi_02",
      "x": 82.0,
      "y": 78.5,
      "scale": 1.0,
      "rotation": 10
    }
  ]
}
```

## 5. Thiết kế API Contract (RESTful)

| Method | Endpoint | Mô tả | Caching / Bảo mật |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/assets/` | Lấy danh sách Theme, Sticker, Charm, Nhạc Tết. | Cache Redis 24h + Cache Cloudflare CDN. |
| `POST` | `/api/v1/cards/` | Tạo thiệp mới, trả về `slug` và link chia sẻ. | Bắt buộc **Cloudflare Turnstile token** + Rate Limit chặt. |
| `GET` | `/api/v1/cards/{slug}/` | Lấy thông tin chi tiết thiệp để hiển thị. | Cache Redis (TTL 24h) + Cloudflare CDN. |
| `POST` | `/api/v1/cards/{slug}/view/` | Ghi nhận lượt mở thiệp (tùy chọn). | Rate Limit theo IP, cập nhật bất đồng bộ hoặc qua Redis counter. |

## 6. Thiết kế Giao diện Mobile-First, UX & Tối ưu Zalo WebView

### 6.1. Chuẩn hóa khung hiển thị (Desktop & Mobile)

* **Khóa tỷ lệ khung thiệp:** Luôn sử dụng tỷ lệ dọc chuẩn di động **`3:4`** hoặc **`9:16`** (`aspect-[3/4]`) trên mọi thiết bị.
  * **Mobile:** Khung thiệp bung vừa vặn chiều ngang màn hình.
  * **Desktop:** Khung thiệp đặt ở trung tâm màn hình kèm hiệu ứng đổ bóng, nền phía sau làm mờ (backdrop blur) cùng tông màu theme.
* **Bố cục thích ứng (Responsive):**
  * **Trang Tạo thiệp (Editor):** Mobile dùng bố cục trên–dưới (khung thiệp chiếm ~60% phía trên, thanh công cụ Bottom Sheet / Tab trượt ngang phía dưới cho thao tác 1 tay). Desktop dùng bố cục chia đôi trái–phải (Split-screen).
  * **Trang Xem thiệp (Viewer):** Mobile hiển thị toàn màn hình (full-bleed), nút bật/tắt nhạc và nút *"Tạo thiệp của riêng bạn"* nổi nhỏ gọn ở góc. Desktop hiển thị ở giữa kèm thanh công cụ nhẹ ở cạnh bên.

### 6.2. Tinh chỉnh trải nghiệm Trang trí & Chia sẻ

* **Cơ chế trang trí thân thiện trên di động:** Tránh bắt buộc kéo-thả tự do (free-form drag & drop) quá phức tạp trên màn hình nhỏ. Ưu tiên cơ chế **chọn mẫu (preset)** kết hợp **chạm để gắn/đổi vị trí** sticker, hoặc giới hạn vùng trang trí rõ ràng (nếu cần kéo-thả tự do thì dùng Konva.js).
* **Cơ chế chia sẻ vào Zalo:** Do chính sách bảo mật, web không đăng nhập không thể tự động gửi tin nhắn thay người dùng. Sử dụng **Zalo Share SDK / Web Share API (`navigator.share`)** để mở nhanh cửa sổ chọn người nhận, kèm nút **"Sao chép liên kết"** dự phòng.
* **Tối ưu SEO Preview trên Zalo:** Dùng **Next.js `generateMetadata()`** (SSR) tại trang `/c/[slug]` để render động thẻ Open Graph:
  * `og:title`: *"Bạn nhận được một thiệp chúc Tết từ {sender_name} 🧧"*
  * `og:description`: Trích đoạn lời chúc ngắn.
  * `og:image`: Ảnh bìa tương ứng với `theme_id` của thiệp (tỷ lệ `1200x630` chuẩn Zalo).

### 6.3. Xử lý đặc thù Mobile & Zalo Browser

* **Mở khóa tự động phát nhạc (Autoplay Policy):** Trang xem thiệp luôn bắt đầu bằng màn hình phong bì lì xì / thiệp đóng kèm nút **"Mở thiệp"**. Cú chạm (`onClick`) của người nhận sẽ mở khóa âm thanh để `audio.play()` chạy mượt mà trên cả iOS Safari và Zalo WebView.
* **Chiều cao màn hình động:** Sử dụng `h-[100dvh]` thay vì `h-screen` (`100vh`) và thêm `pb-[env(safe-area-inset-bottom)]` để né thanh điều hướng Zalo/Safari và thanh Home iPhone.
* **Chống Auto-Zoom trên iOS:** Mọi thẻ `<input>` và `<textarea>` bắt buộc có `font-size >= 16px` (`text-base`).
* **Tránh xung đột cử chỉ:** Gắn `touch-action: none` lên khung thiệp khi người dùng kéo thả sticker để không làm cuộn trang.
* **Vùng chạm tiêu chuẩn:** Mọi nút bấm tương tác có kích thước tối thiểu `44x44px`.
* **Hiệu ứng nhẹ (GPU-accelerated):** Chỉ dùng CSS `transform` và `opacity` (thông qua Framer Motion) cho hoa rơi/mở thiệp; **tránh dùng file GIF nặng hoặc video nền** vì dễ gây giật lag và nóng máy trong Zalo WebView.

## 7. Quy trình Bảo mật & Chịu tải

### 7.1. Bảo mật đa tầng (Không đăng nhập)

1. **Chống Bot & Spam tạo thiệp:**
   * **Cloudflare Turnstile:** Tích hợp dạng vô hình (invisible/managed) vào form tạo thiệp (không bắt người dùng chọn ảnh đèn giao thông). Backend Django bắt buộc gọi API của Cloudflare để xác thực token trước khi lưu DB.
   * **Rate Limiting 2 lớp:**
     * *Lớp 1 (Cloudflare WAF tại Edge):* Giới hạn tối đa `5 requests / phút / IP` cho endpoint `POST /api/v1/cards/`.
     * *Lớp 2 (Django DRF + Redis):* Cấu hình `AnonRateThrottle` dự phòng.
2. **Chống XSS & Injection:**
   * Backend làm sạch toàn bộ text đầu vào bằng thư viện `nh3` (hoặc `bleach`) trước khi lưu.
   * Frontend không sử dụng `dangerouslySetInnerHTML`.
   * Kiểm soát kích thước payload JSON (`design_config` tối đa 5KB).
3. **Bảo mật HTTP & Quyền riêng tư:**
   * Cấu hình `django-cors-headers` chỉ cho phép domain Frontend truy cập.
   * Bật các Security Headers trên Cloudflare/Django: `Content-Security-Policy (CSP)`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security (HSTS)`.
   * Sử dụng `NanoID` / `ShortUUID` ngẫu nhiên thay cho ID tự tăng để ngăn người lạ dò quét thiệp.

### 7.2. Tối ưu Hiệu năng & Chịu tải đêm Giao thừa

* **Chiến lược Cache:**
  * `GET /api/v1/cards/{slug}/` được cache trong Redis ngay sau khi đọc lần đầu và có thể cache cả trang HTML trên Cloudflare CDN (vì thiệp tạo xong không chỉnh sửa).
  * Toàn bộ ảnh theme, sticker (định dạng **WebP/SVG**, nhẹ hơn PNG 30–50%) và nhạc Tết (**MP3 96–128kbps**) phân phối trực tiếp qua **Cloudflare CDN** (từ R2 hoặc Azure Blob).
* **Tải lười (Lazy Load):** Chỉ tải ảnh thumbnail nhỏ khi mở tab sticker; chỉ tải file nhạc khi người dùng bấm chọn hoặc bấm "Mở thiệp".
* **Dọn dẹp dữ liệu:** Thiết lập tác vụ định kỳ (Cronjob / Azure Container Apps Job) tự động xóa các thiệp cũ hơn 90 ngày để tiết kiệm chi phí PostgreSQL trên Azure.

## 8. Lộ trình Triển khai (Implementation Roadmap)

### Giai đoạn 1: Khởi tạo Hạ tầng & MVP (Tuần 1)

* [ ] Thiết lập cấu trúc thư mục gốc (`.docs/`, `.gitignore`, `.env`, `.env.example`, `backend/requirements.txt`).
* [ ] Dựng `docker-compose.yml` cho môi trường local (Django, PostgreSQL, Redis, Next.js).
* [ ] Xây dựng cấu trúc phân tầng Backend (`models`, `serializers`, `validators`, `services`, `views`).
* [ ] Hoàn thiện API tạo/xem thiệp cơ bản và kết nối Redis cache.
* [ ] Dựng giao diện Next.js Mobile-First (bật Device Toolbar ở kích thước `375×667px` và `390×844px` ngay từ đầu): chọn theme, nhập lời chúc, màn hình mở phong bì phát nhạc.

### Giai đoạn 2: Tính năng Trang trí & Tích hợp Zalo (Tuần 2)

* [ ] Chuẩn bị bộ tài nguyên Tết (Theme WebP, Sticker SVG/WebP, Nhạc MP3 96–128kbps) và upload lên Cloudflare R2 / Azure Blob.
* [ ] Xây dựng trình trang trí sticker (preset + chạm/kéo thả) lưu tọa độ `%` trong `design_config`.
* [ ] Cấu hình SSR Open Graph Meta Tags và nút chia sẻ Zalo / Copy Link.
* [ ] **Kiểm thử thực tế trên thiết bị thật:** Gửi link vào "Cloud của tôi" trên Zalo (cả iOS và Android) để kiểm tra preview, font chữ, âm thanh và bố cục.

### Giai đoạn 3: Bảo mật, Load Test & Deploy Production (Tuần 3)

* [ ] Tích hợp Cloudflare Turnstile và cấu hình Rate Limit đa tầng.
* [ ] Viết kịch bản kiểm thử chịu tải bằng **k6** hoặc **Locust** (giả lập hàng nghìn lượt xem thiệp đồng thời).
* [ ] Triển khai lên **Azure Container Apps** (hoặc App Service), cấu hình auto-scaling, cronjob dọn dẹp dữ liệu và trỏ DNS qua **Cloudflare**.