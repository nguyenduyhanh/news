# News

Trang tin công nghệ và AI tự cập nhật. Mỗi 6 giờ, GitHub Actions chạy script lấy tin từ RSS và trang tin chính thức, bỏ tin trùng, gắn danh mục và nhãn bằng từ khóa, rồi lưu thành file JSON trong repo. Cloudflare Pages thấy commit mới thì tự build lại web tĩnh bằng Astro.

Phần lấy tin **không dùng AI, không tốn token**. Web chỉ hiện tiêu đề, trích đoạn ngắn và link về bài gốc, không đăng lại toàn bộ bài.

## Cấu trúc thư mục

```
news/
  .github/workflows/fetch.yml   # lịch lấy tin (4 lần mỗi ngày) và nút chạy tay
  config/
    taxonomy.ts                 # lĩnh vực và mục con (Công nghệ > AI, Lập trình)
    sources.ts                  # danh sách nguồn, mỗi nguồn có công tắc enabled
    tags.ts                     # từ khóa gắn nhãn công ty và chủ đề
  lib/
    types.ts                    # dạng dữ liệu một tin
    match.ts                    # so khớp từ khóa theo nguyên từ
  scripts/
    fetch.ts                    # chương trình chính: lấy, lọc, bỏ trùng, lưu
    sources-fetch.ts            # đọc RSS, trang HTML (cheerio), API Hacker News
    normalize.ts                # chuẩn hóa link, tiêu đề, trích đoạn
    tag.ts                      # gán danh mục, công ty, chủ đề
    dedupe.ts                   # bỏ trùng và gộp tin cùng sự kiện
    store.ts                    # đọc ghi file JSON
    selftest.ts                 # kiểm tra nhanh không cần mạng (npm test)
  data/
    items/YYYY-MM.json          # tin theo tháng
    seen.json                   # link và tiêu đề đã lấy, để không lấy lại
    source-status.json          # tình trạng từng nguồn (lỗi, số lần liền không có tin)
  src/                          # giao diện Astro + Tailwind
    pages/index.astro                      # trang chủ: Nổi bật hôm nay + 5 tin mới mỗi mục
    pages/[section]/index.astro            # /cong-nghe
    pages/[section]/[category]/index.astro # /cong-nghe/ai, /cong-nghe/lap-trinh
    pages/cong-ty/[slug].astro             # /cong-ty/openai ...
    pages/chu-de/[slug].astro              # /chu-de/nghien-cuu ...
    pages/**/rss.xml.ts                    # RSS riêng cho web và từng danh mục
```

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
git clone https://github.com/nguyenduyhanh/news.git
cd news
npm install
npm test          # kiểm tra phần đọc RSS, chuẩn hóa, gắn nhãn (không cần mạng)
npm run fetch     # lấy tin mới vào data/
npm run dev       # mở http://localhost:4321
npm run build     # build web tĩnh ra thư mục dist/
```

Chạy `npm run fetch` lần hai sẽ không bị trùng tin. Script in ra từng nguồn được bao nhiêu tin mới và nguồn nào lỗi.

## Thêm hoặc tắt nguồn

Mở `config/sources.ts`:

- Tắt một nguồn: đổi `enabled: true` thành `enabled: false`.
- Thêm nguồn RSS: chép một khối có sẵn, đổi `id`, `name`, `url`, `section`. Nếu nguồn chỉ đăng tin AI thì đặt `defaultCategory: "ai"`. Báo tổng hợp nhiều loại tin thì đặt `requireKeyword: true` để chỉ giữ tin có từ khóa liên quan.
- Nguồn không có RSS: dùng `type: "html"` và `selector` (xem nguồn Anthropic). Mở trang thật ra xem cấu trúc rồi mới viết selector, và đọc `robots.txt` của trang trước.

Trước khi thêm nguồn, mở thử địa chỉ RSS và đọc điều khoản sử dụng. Ví dụ Genk yêu cầu ghi "Theo Genk.vn" (đã đặt trong trường `attribution`), VnExpress chỉ cho dùng miễn phí với mục đích cá nhân và phi lợi nhuận.

Nguồn đang tắt:

- Mistral AI, The Verge AI: chưa kiểm tra được địa chỉ RSS.
- VnExpress Khoa học công nghệ, Genk Công nghệ: lần chạy thử đầu tiên trên GitHub Actions (23/12/2026) nhận lỗi 404. Thử `npm run fetch` trên máy sau khi bật lại, chạy được thì để bật.

Meta AI và xAI chưa có nguồn riêng, tin của họ đến qua báo công nghệ.

## Thêm lĩnh vực mới (ví dụ Tài chính)

1. Thêm khối `"tai-chinh"` vào `sections` trong `config/taxonomy.ts` (đã có ví dụ trong comment), kèm `notice: "Tin tổng hợp, không phải lời khuyên đầu tư."`.
2. Thêm nguồn tài chính vào `config/sources.ts` với `section: "tai-chinh"`.
3. Build lại. Menu, trang `/tai-chinh`, các trang mục con và RSS tự sinh ra, không phải sửa giao diện.

## Cách gán danh mục (không tốn token)

1. Nguồn chỉ đăng một loại tin (`defaultCategory`) thì gán luôn.
2. Còn lại chấm điểm từ khóa: từ khóa trong tiêu đề được 3 điểm, trong trích đoạn được 1 điểm. Mục con nhiều điểm nhất là mục chính, nếu đạt ít nhất 3 điểm. Dưới ngưỡng thì tin chỉ nằm ở trang lĩnh vực.
3. Từ khóa so theo nguyên từ, nên "AI" không khớp nhầm vào "said".

Gắn sai thì sửa từ khóa trong `config/taxonomy.ts` và `config/tags.ts`.

## Bỏ trùng

1. Cùng link (đã bỏ `utm_`, `www`, dấu `/` cuối, đổi http thành https).
2. Cùng tiêu đề (chữ thường, bỏ dấu câu).
3. Cùng sự kiện: hai tin trong vòng 48 giờ, chung công ty, tiêu đề giống nhau từ 60% trở lên thì gộp. Tin từ nguồn chính thức làm tin chính, các báo khác hiện ở mục "Các báo khác cũng đưa tin".

## Lịch lấy tin trên GitHub Actions

File `.github/workflows/fetch.yml` chạy lúc phút 17 của 0h, 6h, 12h, 18h giờ UTC (7h17, 13h17, 19h17, 1h17 giờ Việt Nam), rồi commit thư mục `data/` lên nhánh `main`.

- Chạy tay: tab **Actions** → **Lay tin** → **Run workflow**.
- Nguồn nào 3 lần liền lỗi sẽ hiện trong phần "Cảnh báo nguồn" ở log của lần chạy, và trong `data/source-status.json`.
- Repo công khai nên GitHub Actions miễn phí. Lịch chạy của repo công khai tự tắt nếu repo không có hoạt động trong 60 ngày; vì mỗi lần chạy đều commit nên repo luôn có hoạt động, nhưng nên xem tab Actions mỗi tháng một lần.

## Deploy lên Cloudflare Pages (bạn tự làm)

Bước này cần tài khoản Cloudflare của bạn nên mình chưa làm.

1. Tạo tài khoản miễn phí ở https://dash.cloudflare.com.
2. Vào **Workers & Pages** → **Create** → chọn thẻ **Pages** → **Import an existing Git repository** (tên nút có thể đổi theo giao diện mới).
3. Kết nối GitHub và chọn repo `nguyenduyhanh/news`.
4. Cấu hình build:
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Production branch: `main`
5. Bấm **Save and Deploy**. Xong sẽ có địa chỉ dạng `ten-du-an.pages.dev`.
6. Vào **Settings** → **Variables and Secrets** của dự án Pages, thêm biến `SITE_URL` bằng địa chỉ vừa có (ví dụ `https://news-abc.pages.dev`), rồi deploy lại để link trong RSS đúng địa chỉ.

File `.node-version` báo cho Cloudflare dùng Node 22. Mỗi lần GitHub Actions commit tin mới, Cloudflare tự build lại, khoảng 120 lần mỗi tháng, dưới giới hạn 500 lần của gói miễn phí.

## Kiểm tra hằng tháng

- Tab Actions còn chạy đều.
- Số lần build trên Cloudflare.
- `data/source-status.json`: nguồn nào có `lastError` hoặc `emptyStreak` cao thì kiểm tra lại địa chỉ hoặc selector.

## Lưu ý bản quyền

- Chỉ hiện tiêu đề, trích đoạn tối đa 160 ký tự và link bài gốc. Không chép hay dịch toàn bộ bài.
- Tôn trọng thẻ robots của bài gốc: `nosnippet` thì không trích, `max-snippet:N` thì trích không quá N ký tự (lưu ở `data/snippets.json`). Báo Việt Nam (`lang: "vi"`, `tier: "press"`) mặc định chỉ hiện tiêu đề và link, không trích đoạn, không ảnh; chỉ đặt `excerpt: true` / `images: true` khi đã có thỏa thuận với tòa soạn. Nguồn khác đặt `excerpt: false` hoặc `images: false` để tắt.
- Trang `/chinh-sach` nói rõ cách làm và cách yêu cầu gỡ nội dung.
- Ghi rõ nguồn trên mỗi tin.
- Ảnh: làm theo cách các trang gom tin lớn (Google News, Flipboard) đang làm:
  - Chỉ dùng ảnh xem trước mà chính trang gốc công bố để chia sẻ: ảnh trong RSS của nguồn, hoặc thẻ `og:image` / `twitter:image` của bài.
  - Không tải về, không lưu, không sửa ảnh: trang hiện ảnh trực tiếp từ máy chủ của nguồn, ảnh nhỏ, ghi "Ảnh: tên miền" và dẫn link về bài gốc.
  - Tôn trọng lựa chọn của trang gốc: bài có thẻ robots `max-image-preview:none` hoặc `noimageindex` (hoặc header `X-Robots-Tag` tương tự) thì không hiện ảnh.
  - Muốn tắt hẳn ảnh của một nguồn: thêm `images: false` vào nguồn đó trong `config/sources.ts`.
  - Không có ảnh hoặc ảnh lỗi thì hiện hình minh họa tự tạo. Chân trang có link để chủ trang báo gỡ ảnh.
  - Danh sách ảnh nằm ở `data/images.json` (id tin → địa chỉ ảnh, rỗng là không có).
- Nếu sau này có quảng cáo hay affiliate: tắt nguồn VnExpress hoặc xin phép, và thêm trang chính sách riêng tư.
- Pháp lý ở Việt Nam (không phải tư vấn pháp lý): Nghị định 147/2024/NĐ-CP (Điều 24, 25) yêu cầu trang cá nhân có cung cấp thông tin tổng hợp phải có Giấy phép thiết lập trang thông tin điện tử tổng hợp; giấy phép cấp cho tổ chức, doanh nghiệp, cần tên miền .vn, máy chủ tại Việt Nam và thỏa thuận bằng văn bản nếu dẫn lại tin của cơ quan báo chí. Nghị định 174/2026/NĐ-CP (hiệu lực 1/7/2026) phạt việc sao chép, đăng lại tác phẩm báo chí không được đồng ý; chia sẻ link đơn thuần không bị coi là vi phạm. Trước khi mở rộng hoặc kiếm tiền từ trang, nên hỏi luật sư.

## Việc tiếp theo (theo kế hoạch)

- Thử và bật thêm nguồn: The Verge, Mistral, Meta AI Blog (đọc HTML).
- Tìm kiếm bằng Pagefind.
- Tóm tắt và dịch bằng AI (tùy chọn, có tốn phí, khóa API để trong GitHub Secrets).
