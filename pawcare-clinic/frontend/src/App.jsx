import { useEffect, useState } from "react";
import {
  cancelStay,
  completeStay,
  createStay,
  fetchDailyReport,
  fetchHealth,
  fetchRescheduleHistory,
  fetchStays,
  rescheduleStay,
} from "./api/staysApi";

const INITIAL_FORM = {
  petName: "",
  ownerName: "",
  kennelType: "SMALL",
  checkInDate: "2026-12-24",
  nights: 2,
};

export default function App() {
  const [today, setToday] = useState("...");
  const [stays, setStays] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("");
  const [petNameFilter, setPetNameFilter] = useState("");
  const [banner, setBanner] = useState(null);
  const [newDates, setNewDates] = useState({});
  const [loyaltyCodes, setLoyaltyCodes] = useState({});
  const [history, setHistory] = useState({});
  const [reportDate, setReportDate] = useState("2026-12-20");
  const [report, setReport] = useState(null);

  async function refreshList(nextStatus = statusFilter, nextPetName = petNameFilter) {
    try {
      const [healthData, staysData] = await Promise.all([
        fetchHealth(),
        fetchStays({ status: nextStatus, petName: nextPetName }),
      ]);
      setToday(healthData.today);
      setStays(staysData.stays);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createStay({ ...form, nights: Number(form.nights) });
      setBanner({ type: "ok", text: `Đã tạo đơn #${data.stay.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }

    async function handleCancel(stayId) {
      try {
        const data = await cancelStay(stayId);
        setBanner({ type: "ok", text: `Đã huỷ đơn #${data.stay.id}` });
        await refreshList();
      } catch (err) {
        setBanner({ type: "err", text: err.message });
      }

      async function handleReschedule(stayId) {
        try {
          const data = await rescheduleStay(stayId, newDates[stayId]);
          setBanner({
            type: "ok",
            text: `Đã đổi ngày đơn #${stayId}, phí đổi ${data.fee.toLocaleString("vi-VN")} VND`,
          });
          setHistory((current) => ({ ...current, [stayId]: data.history }));
          await refreshList();
        } catch (err) {
          setBanner({ type: "err", text: err.message });
        }
      }

      async function handleComplete(stayId) {
        try {
          const data = await completeStay(stayId, loyaltyCodes[stayId]);
          setBanner({ type: "ok", text: `Đã hoàn tất đơn #${data.stay.id}` });
          await refreshList();
        } catch (err) {
          setBanner({ type: "err", text: err.message });
        }
      }

      async function handleHistory(stayId) {
        try {
          const data = await fetchRescheduleHistory(stayId);
          setHistory((current) => ({ ...current, [stayId]: data.history }));
        } catch (err) {
          setBanner({ type: "err", text: err.message });
        }
      }

      async function handleReport(event) {
        event.preventDefault();
        try {
          setReport(await fetchDailyReport(reportDate));
          setBanner(null);
        } catch (err) {
          setReport(null);
          setBanner({ type: "err", text: err.message });
        }
      }
    }
  }

  return (
    <div>
      <h1>PawCare - Quản lý lịch lưu trú thú cưng</h1>
      <div className="meta">Ngày hệ thống (TODAY): {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo đơn lưu trú mới</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <input
            placeholder="Tên thú cưng"
            value={form.petName}
            onChange={(e) => setForm({ ...form, petName: e.target.value })}
            required
          />
          <input
            placeholder="Tên chủ nuôi"
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            required
          />
          <select
            value={form.kennelType}
            onChange={(e) => setForm({ ...form, kennelType: e.target.value })}
          >
            <option value="SMALL">Chuồng SMALL (200.000/đêm)</option>
            <option value="LARGE">Chuồng LARGE (250.000/đêm)</option>
          </select>
          <input
            type="date"
            value={form.checkInDate}
            onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
            required
          />
          <input
            type="number"
            min="1"
            max="30"
            value={form.nights}
            onChange={(e) => setForm({ ...form, nights: e.target.value })}
            required
          />
          <button type="submit">Đặt lịch</button>
        </form>
      </div>

      <div className="card">
        <h3>Danh sách đơn lưu trú</h3>
        <div className="filter-row">
          <input
            placeholder="Tên thú cưng"
            value={petNameFilter}
            onChange={(e) => setPetNameFilter(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="BOOKED">BOOKED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
          <button type="button" onClick={() => refreshList(statusFilter, petNameFilter)}>
            Lọc
          </button>
        </div>

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Thú cưng</th>
              <th>Chủ nuôi</th>
              <th>Chuồng</th>
              <th>Ngày nhận</th>
              <th>Số đêm</th>
              <th>Tổng tiền</th>
              <th>Phí đổi</th>
              <th>Số lần đổi</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {stays.map((stay) => (
              <tr key={stay.id}>
                <td>{stay.id}</td>
                <td>{stay.petName}</td>
                <td>{stay.ownerName}</td>
                <td>{stay.kennelType}</td>
                <td>{stay.checkInDate}</td>
                <td>{stay.nights}</td>
                <td>{stay.totalPrice.toLocaleString("vi-VN")}</td>
                <td>{(stay.totalFee || 0).toLocaleString("vi-VN")}</td>
                <td>{stay.rescheduleCount || 0}</td>
                <td>{stay.status}</td>
                <td>
                  {stay.status === "BOOKED" && (
                    <>
                      <button type="button" onClick={() => handleCancel(stay.id)}>Huỷ</button>{" "}
                      <input
                        type="date"
                        value={newDates[stay.id] || ""}
                        onChange={(e) =>
                          setNewDates((current) => ({ ...current, [stay.id]: e.target.value }))
                        }
                      />
                      <button type="button" onClick={() => handleReschedule(stay.id)}>Đổi ngày</button>{" "}
                      <input
                        placeholder="Mã ưu đãi"
                        value={loyaltyCodes[stay.id] || ""}
                        onChange={(e) =>
                          setLoyaltyCodes((current) => ({ ...current, [stay.id]: e.target.value }))
                        }
                      />
                      <button type="button" onClick={() => handleComplete(stay.id)}>Hoàn tất</button>
                    </>
                  )}
                  <button type="button" className="secondary" onClick={() => handleHistory(stay.id)}>
                    Lịch sử
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {Object.entries(history).map(([stayId, logs]) => (
        <div className="card" key={stayId}>
          <h3>Lịch sử đổi lịch đơn #{stayId}</h3>
          {logs.length === 0 ? (
            <div>Chưa có lịch sử đổi lịch.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Ngày cũ</th><th>Ngày mới</th><th>Báo trước</th><th>Phí</th><th>Ngày thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.oldDate}</td>
                    <td>{log.newDate}</td>
                    <td>{log.daysBefore} ngày</td>
                    <td>{log.fee.toLocaleString("vi-VN")}</td>
                    <td>{log.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}

      <div className="card">
        <h3>Báo cáo theo ngày</h3>
        <form className="filter-row" onSubmit={handleReport}>
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            required
          />
          <button type="submit">Xem báo cáo</button>
        </form>
        {report && (
          <div>
            <p>
              <strong>Ngày:</strong> {report.date} |{" "}
              <strong>SMALL:</strong> {report.capacity.small.booked}/4 đã đặt, {report.capacity.small.available} còn trống |{" "}
              <strong>LARGE:</strong> {report.capacity.large.booked}/4 đã đặt, {report.capacity.large.available} còn trống
            </p>
            <p>
              <strong>Số đơn hoàn tất:</strong> {report.revenue.count} |{" "}
              <strong>Tổng tiền:</strong> {report.revenue.totalPrice.toLocaleString("vi-VN")} |{" "}
              <strong>Phí đổi:</strong> {report.revenue.totalFee.toLocaleString("vi-VN")} |{" "}
              <strong>Giảm giá:</strong> {report.revenue.discount.toLocaleString("vi-VN")} |{" "}
              <strong>Thực thu:</strong> {report.revenue.finalAmount.toLocaleString("vi-VN")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
