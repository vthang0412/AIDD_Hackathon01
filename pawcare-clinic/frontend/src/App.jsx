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

const WORKSPACES = [
  { id: "list", label: "Danh sách" },
  { id: "create", label: "Tạo đơn" },
  { id: "reschedule", label: "Đổi lịch" },
  { id: "complete", label: "Hoàn tất" },
  { id: "history", label: "Lịch sử" },
  { id: "report", label: "Báo cáo" },
];

export default function App() {
  const [today, setToday] = useState("...");
  const [stays, setStays] = useState([]);
  const [allStays, setAllStays] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("");
  const [petNameFilter, setPetNameFilter] = useState("");
  const [banner, setBanner] = useState(null);
  const [activeWorkspace, setActiveWorkspace] = useState("list");
  const [pendingCancel, setPendingCancel] = useState(null);
  const [selectedRescheduleId, setSelectedRescheduleId] = useState("");
  const [newDate, setNewDate] = useState("");
  const [selectedCompleteId, setSelectedCompleteId] = useState("");
  const [loyaltyCode, setLoyaltyCode] = useState("");
  const [selectedHistoryId, setSelectedHistoryId] = useState("");
  const [history, setHistory] = useState(null);
  const [reportDate, setReportDate] = useState("2026-12-20");
  const [report, setReport] = useState(null);

  const bookableStays = allStays.filter((stay) => stay.status === "BOOKED");

  async function refreshList(nextStatus = statusFilter, nextPetName = petNameFilter) {
    try {
      const [healthData, staysData, allStaysData] = await Promise.all([
        fetchHealth(),
        fetchStays({ status: nextStatus, petName: nextPetName }),
        fetchStays(),
      ]);
      setToday(healthData.today);
      setStays(staysData.stays);
      setAllStays(allStaysData.stays);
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
  }

  async function handleConfirmCancel() {
    if (!pendingCancel) return;
    try {
      const data = await cancelStay(pendingCancel.id);
      setBanner({ type: "ok", text: `Đã huỷ đơn #${data.stay.id}` });
      setPendingCancel(null);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleReschedule(event) {
    event.preventDefault();
    try {
      const data = await rescheduleStay(Number(selectedRescheduleId), newDate);
      setBanner({
        type: "ok",
        text: `Đã đổi ngày đơn #${selectedRescheduleId}, phí đổi ${data.fee.toLocaleString("vi-VN")} VND`,
      });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleComplete(event) {
    event.preventDefault();
    try {
      const data = await completeStay(Number(selectedCompleteId), loyaltyCode);
      setBanner({ type: "ok", text: `Đã hoàn tất đơn #${data.stay.id}` });
      setSelectedCompleteId("");
      setLoyaltyCode("");
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleHistory(event) {
    event.preventDefault();
    try {
      const data = await fetchRescheduleHistory(Number(selectedHistoryId));
      setHistory(data.history);
    } catch (err) {
      setHistory(null);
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

  function renderBookedStayOptions() {
    if (bookableStays.length === 0) {
      return <option value="">Không có đơn BOOKED phù hợp</option>;
    }
    return bookableStays.map((stay) => (
      <option key={stay.id} value={stay.id}>
        #{stay.id} - {stay.petName} ({stay.checkInDate})
      </option>
    ));
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>PawCare</h1>
          <p>Quản lý lịch lưu trú thú cưng</p>
        </div>
        <div className="meta">Ngày hệ thống (TODAY): {today}</div>
      </header>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <nav className="workspace-nav" aria-label="Khu vực làm việc">
        {WORKSPACES.map((workspace) => (
          <button
            key={workspace.id}
            type="button"
            className={activeWorkspace === workspace.id ? "workspace-tab active" : "workspace-tab"}
            aria-current={activeWorkspace === workspace.id ? "page" : undefined}
            onClick={() => setActiveWorkspace(workspace.id)}
          >
            {workspace.label}
          </button>
        ))}
      </nav>

      {activeWorkspace === "list" && (
        <section className="card workspace-panel">
          <div className="section-heading">
            <div>
              <h2>Danh sách đơn lưu trú</h2>
              <p>Xem và lọc đơn. Các thao tác khác có khu vực riêng.</p>
            </div>
            <span className="record-count">{stays.length} đơn</span>
          </div>

          <div className="filter-row">
            <input
              aria-label="Lọc theo tên thú cưng"
              placeholder="Tên thú cưng"
              value={petNameFilter}
              onChange={(e) => setPetNameFilter(e.target.value)}
            />
            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="BOOKED">BOOKED</option>
              <option value="CANCELLED">CANCELLED</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
            <button type="button" onClick={() => refreshList(statusFilter, petNameFilter)}>
              Lọc
            </button>
          </div>

          {pendingCancel && (
            <div className="confirmation-panel" role="alert">
              <div>
                <strong>Xác nhận huỷ đơn #{pendingCancel.id} - {pendingCancel.petName}?</strong>
                <p>Đơn sẽ được giữ lại trong hệ thống với trạng thái CANCELLED.</p>
              </div>
              <div className="form-actions">
                <button type="button" onClick={handleConfirmCancel}>Xác nhận huỷ</button>
                <button type="button" className="button-muted" onClick={() => setPendingCancel(null)}>
                  Quay lại
                </button>
              </div>
            </div>
          )}

          {stays.length === 0 ? (
            <div className="empty-state">Không tìm thấy đơn phù hợp.</div>
          ) : (
            <div className="table-scroll">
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
                        {stay.status === "BOOKED" ? (
                          <button
                            type="button"
                            className="button-danger"
                            onClick={() => setPendingCancel(stay)}
                          >
                            Huỷ
                          </button>
                        ) : (
                          <span className="muted">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeWorkspace === "create" && (
        <section className="card workspace-panel">
          <div className="section-heading">
            <div>
              <h2>Tạo đơn lưu trú</h2>
              <p>Nhập thông tin thú cưng để đặt lịch.</p>
            </div>
          </div>
          <form className="form-grid" onSubmit={handleCreate}>
            <label>
              Tên thú cưng
              <input
                value={form.petName}
                onChange={(e) => setForm({ ...form, petName: e.target.value })}
                required
              />
            </label>
            <label>
              Tên chủ nuôi
              <input
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                required
              />
            </label>
            <label>
              Loại chuồng
              <select
                value={form.kennelType}
                onChange={(e) => setForm({ ...form, kennelType: e.target.value })}
              >
                <option value="SMALL">SMALL (200.000/đêm)</option>
                <option value="LARGE">LARGE (250.000/đêm)</option>
              </select>
            </label>
            <label>
              Ngày nhận chuồng
              <input
                type="date"
                value={form.checkInDate}
                onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
                required
              />
            </label>
            <label>
              Số đêm
              <input
                type="number"
                min="1"
                max="30"
                value={form.nights}
                onChange={(e) => setForm({ ...form, nights: e.target.value })}
                required
              />
            </label>
            <div className="form-actions">
              <button type="submit">Tạo đơn</button>
            </div>
          </form>
        </section>
      )}

      {activeWorkspace === "reschedule" && (
        <section className="card workspace-panel">
          <div className="section-heading">
            <div>
              <h2>Đổi ngày nhận chuồng</h2>
              <p>Chọn một đơn BOOKED và ngày nhận chuồng mới.</p>
            </div>
          </div>
          {bookableStays.length === 0 ? (
            <div className="empty-state">Không có đơn BOOKED phù hợp để đổi lịch.</div>
          ) : (
            <form className="operation-form" onSubmit={handleReschedule}>
              <label>
                Đơn lưu trú
                <select
                  value={selectedRescheduleId}
                  onChange={(e) => setSelectedRescheduleId(e.target.value)}
                  required
                >
                  <option value="">Chọn đơn</option>
                  {renderBookedStayOptions()}
                </select>
              </label>
              <label>
                Ngày nhận chuồng mới
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  required
                />
              </label>
              <div className="form-actions">
                <button type="submit" disabled={!selectedRescheduleId || !newDate}>
                  Đổi lịch
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {activeWorkspace === "complete" && (
        <section className="card workspace-panel">
          <div className="section-heading">
            <div>
              <h2>Hoàn tất đơn</h2>
              <p>Chỉ hoàn tất đơn đã tới ngày nhận chuồng. Mã ưu đãi không bắt buộc.</p>
            </div>
          </div>
          {bookableStays.length === 0 ? (
            <div className="empty-state">Không có đơn BOOKED phù hợp để hoàn tất.</div>
          ) : (
            <form className="operation-form" onSubmit={handleComplete}>
              <label>
                Đơn lưu trú
                <select
                  value={selectedCompleteId}
                  onChange={(e) => setSelectedCompleteId(e.target.value)}
                  required
                >
                  <option value="">Chọn đơn</option>
                  {renderBookedStayOptions()}
                </select>
              </label>
              <label>
                Mã ưu đãi (không bắt buộc)
                <input
                  value={loyaltyCode}
                  onChange={(e) => setLoyaltyCode(e.target.value)}
                  placeholder="PAW10"
                />
              </label>
              <div className="form-actions">
                <button type="submit" disabled={!selectedCompleteId}>Hoàn tất</button>
              </div>
            </form>
          )}
        </section>
      )}

      {activeWorkspace === "history" && (
        <section className="card workspace-panel">
          <div className="section-heading">
            <div>
              <h2>Lịch sử đổi lịch</h2>
              <p>Có thể xem lịch sử của mọi đơn, kể cả đơn đã huỷ hoặc hoàn tất.</p>
            </div>
          </div>
          {allStays.length === 0 ? (
            <div className="empty-state">Chưa có đơn lưu trú để xem lịch sử.</div>
          ) : (
            <form className="operation-form" onSubmit={handleHistory}>
              <label>
                Đơn lưu trú
                <select
                  value={selectedHistoryId}
                  onChange={(e) => {
                    setSelectedHistoryId(e.target.value);
                    setHistory(null);
                  }}
                  required
                >
                  <option value="">Chọn đơn</option>
                  {allStays.map((stay) => (
                    <option key={stay.id} value={stay.id}>
                      #{stay.id} - {stay.petName} ({stay.status})
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button type="submit" disabled={!selectedHistoryId}>Xem lịch sử</button>
              </div>
            </form>
          )}
          {history && (
            history.length === 0 ? (
              <div className="empty-state">Đơn này chưa có lịch sử đổi lịch.</div>
            ) : (
              <div className="table-scroll history-results">
                <table>
                  <thead>
                    <tr>
                      <th>Ngày cũ</th>
                      <th>Ngày mới</th>
                      <th>Báo trước</th>
                      <th>Phí</th>
                      <th>Ngày thực hiện</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((log) => (
                      <tr key={log.id}>
                        <td>{log.oldDate}</td>
                        <td>{log.newDate}</td>
                        <td>{log.daysBefore} ngày</td>
                        <td>{log.fee.toLocaleString("vi-VN")} VND</td>
                        <td>{log.createdAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </section>
      )}

      {activeWorkspace === "report" && (
        <section className="card workspace-panel">
          <div className="section-heading">
            <div>
              <h2>Báo cáo theo ngày</h2>
              <p>Xem công suất chuồng và doanh thu trong ngày.</p>
            </div>
          </div>
          <form className="operation-form" onSubmit={handleReport}>
            <label>
              Ngày báo cáo
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                required
              />
            </label>
            <div className="form-actions">
              <button type="submit">Xem báo cáo</button>
            </div>
          </form>
          {report && (
            <div className="report-results">
              <h3>Kết quả ngày {report.date}</h3>
              <div className="report-grid">
                <div className="report-metric">
                  <strong>Chuồng SMALL</strong>
                  <span>{report.capacity.small.booked}/4 đã đặt</span>
                  <span>{report.capacity.small.available} còn trống</span>
                </div>
                <div className="report-metric">
                  <strong>Chuồng LARGE</strong>
                  <span>{report.capacity.large.booked}/4 đã đặt</span>
                  <span>{report.capacity.large.available} còn trống</span>
                </div>
                <div className="report-metric">
                  <strong>Đơn hoàn tất</strong>
                  <span>{report.revenue.count} đơn</span>
                  <span>Thực thu: {report.revenue.finalAmount.toLocaleString("vi-VN")} VND</span>
                </div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Tổng tiền</th>
                      <th>Phí đổi</th>
                      <th>Giảm giá</th>
                      <th>Thực thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{report.revenue.totalPrice.toLocaleString("vi-VN")} VND</td>
                      <td>{report.revenue.totalFee.toLocaleString("vi-VN")} VND</td>
                      <td>{report.revenue.discount.toLocaleString("vi-VN")} VND</td>
                      <td>{report.revenue.finalAmount.toLocaleString("vi-VN")} VND</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
