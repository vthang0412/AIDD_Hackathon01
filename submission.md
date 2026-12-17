# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 01
- **Họ và tên:** 
- **Lớp:** 
- **Link repository GitHub:** https://github.com/vthang0412/AIDD_Hackathon01
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** Java 17, Node.js v24.18.0

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này):

```text
- docs/superpowers/specs/2026-12-17-pawcare-hackathon-design.md
- docs/superpowers/specs/pawcare-agent-conventions.md
- docs/superpowers/plans/2026-12-17-pawcare-hackathon-plan.md
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Lọc theo tên, huỷ đơn)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: lọc `" milo "`, trạng thái `UNKNOWN`, huỷ đơn đã huỷ, huỷ đơn không tồn tại).

```shell
GET /api/stays?petName=%20mIlO%20&status=BOOKED
GET /api/stays?status=UNKNOWN
PUT /api/stays/1/cancel
PUT /api/stays/1/cancel
PUT /api/stays/999/cancel
```

```text
200: lọc " milo " cùng trạng thái BOOKED trả đúng đơn ID 1, Milo.
400 {"error":"Invalid stay status"} cho status=UNKNOWN.
200: huỷ ID 1 thành công, status=CANCELLED; dòng dữ liệu vẫn còn.
409 {"error":"Only BOOKED stays can be cancelled"} khi huỷ lại đơn CANCELLED ID 1.
404 {"error":"Stay not found"} cho ID 999.
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Đổi lịch và lịch sử)

Ghi các ca: phí 0, phí 15%, phí 30%, đổi quá 2 lần, ngày mới đủ chỗ, ngày mới sai, đơn đã qua ngày nhận chuồng, xem lịch sử.

```shell
PUT /api/stays/1/reschedule với {"newDate":"2026-12-27"}
PUT /api/stays/15/reschedule với {"newDate":"2026-12-24"}
PUT /api/stays/2/reschedule với {"newDate":"2026-12-23"}
PUT /api/stays/3/reschedule với {"newDate":"2026-12-21"}
PUT /api/stays/10/reschedule với {"newDate":"2026-12-25"} 
PUT /api/stays/11/reschedule với {"newDate":"2026-12-26"}
PUT /api/stays/14/reschedule với {"newDate":"2026-12-27"}
PUT /api/stays/17/reschedule với {"newDate":"2026-02-31"}
GET /api/stays/15/history
```

```text
ID 1: 200, old=2026-12-25, new=2026-12-27, daysBefore=5, fee=0.
ID 15: 200, old=2026-12-21, new=2026-12-24, daysBefore=1, fee=60000 (15%).
ID 2: 200, old=2026-12-22, new=2026-12-23, daysBefore=2, fee=90000 (15%).
ID 3: 200, old=2026-12-20, new=2026-12-21, daysBefore=0, fee=150000 (30%).
ID 10 đã reschedule_count=2 → 409 Maximum reschedule limit (2) reached.
ID 11 sang ngày 2026-12-26 → 409 No available kennels of this type on the new date; ngày này đã có 4 SMALL BOOKED.
ID 14 cũ 2026-12-16 → 409 Cannot reschedule a stay whose check-in date has passed.
ID 17 với 2026-02-31 → 400 newDate is not a valid calendar date.
GET lịch sử ID 15 → 200 và trả bản ghi oldDate/newDate/daysBefore/fee/createdAt.
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Hoàn tất đơn và báo cáo)

Ghi các ca: hoàn tất có `PAW10`, giảm chạm mức 100.000, không nhập mã, mã sai hoặc đơn 1 đêm, đơn chưa tới ngày nhận chuồng, đổi/huỷ sau khi hoàn tất, báo cáo một ngày, báo cáo thiếu ngày.

```shell
PUT /api/stays/21/complete với {"loyaltyCode":"PAW10"}
PUT /api/stays/22/complete với {}
PUT /api/stays/20/complete với {"loyaltyCode":"NOPE"}
PUT /api/stays/13/complete với {"loyaltyCode":"PAW10"}
PUT /api/stays/14/complete với {"loyaltyCode":"PAW10"}
PUT /api/stays/15/complete với {}
PUT /api/stays/21/reschedule hoặc cancel
GET /api/reports/daily?date=2026-12-19
GET /api/reports/daily
GET /api/reports/daily?date=2026-02-31
```

```text
ID 21 PAW10: 200, nights=2, discount=40000, finalAmount=360000, completedDate=2026-12-20.
ID 22 không nhập mã: 200, discount=0, finalAmount=500000.
ID 20 mã sai: 400 Invalid loyaltyCode.
ID 13 có 1 đêm và PAW10: 400 Invalid loyaltyCode.
ID 14 5 đêm, tổng 1.250.000: 200, discount bị chặn 100000, finalAmount=1150000.
ID 15 chưa tới ngày nhận chuồng 2026-12-21: 409 Stay has not reached its check-in date.
Sau khi ID 21 COMPLETED, đổi lịch và huỷ đều 409.
Báo cáo 2026-12-19: capacity SMALL/LARGE đều 0 booked/4 available; revenue 2 đơn, totalPrice 650000, totalFee 60000, discount 40000, finalAmount 670000.
Báo cáo thiếu date: 400 date must be a valid YYYY-MM-DD date.
Báo cáo date=2026-02-31: 400 date is not a valid calendar date.
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `if (stay.getStatus() != StayStatus.BOOKED) { ... }` bị bỏ trong `cancelStay`, `stay.setStatus(CANCELLED)` chạy cho mọi trạng thái. | ID 4 (CANCELLED) hoặc ID 5 (COMPLETED) có thể bị huỷ thành CANCELLED, hoặc COMPLETED bị ghi đè, vi phạm chặn CANCELLED/COMPLETED. | Thêm kiểm tra trước cập nhật: nếu status không phải BOOKED thì ném 409 "Only BOOKED stays can be cancelled". |
| 2 | Dùng `countByCheckInDateAndStatus(newDate, BOOKED)` thay vì đếm theo cả loại chuồng. | Khi đổi ID 3 (LARGE) sang ngày có 4 SMALL nhưng không có LARGE, mã đổi nhầm vẫn báo đủ chỗ hoặc từ chối nhầm; sức chứa phải đếm riêng SMALL/LARGE. | Dùng `countByCheckInDateAndKennelTypeAndStatus(newDate, stay.getKennelType(), StayStatus.BOOKED)` và so sánh tối đa 4. |
| 3 | Tính `daysBefore = ChronoUnit.DAYS.between(stay.getCheckInDate(), newDate)` thay vì số ngày từ TODAY đến ngày nhận chuồng cũ. | ID 1 cũ 2026-12-25 đổi sang 2026-12-27 cho 2 ngày và thu 15% thay vì phải 5 ngày nên phí 0; fee và lịch sử sai. | Tính `ChronoUnit.DAYS.between(getToday(), stay.getCheckInDate())`, rồi mới kiểm tra < 0 và áp dụng tiers 0/15%/30%. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
git log --oneline:
4465fa3 Add rescheduling completion reporting and evidence
997a708 Add stay filtering and cancellation
6ab014b Add PawCare project design and implementation plan
260880e Initial starter kit

git diff --stat 260880e HEAD:
Toàn bộ thay đổi nằm trong docs/superpowers/, pawcare-clinic/backend/,
pawcare-clinic/frontend/ và submission.md; không sửa sample-agent.diff.

npm run build (frontend):
vite v5.4.21; 32 modules transformed; built successfully in 862ms.

git status:
git status sạch sau commit, không có .env, backend/build/, backend/.gradle/,
frontend/node_modules/ trong Git.
```
