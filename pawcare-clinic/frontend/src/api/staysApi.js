async function parseResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchHealth() {
  return parseResponse(await fetch("/api/health"));
}

export async function fetchStays({ status = "", petName = "" } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (petName) params.set("petName", petName);
  const query = params.toString() ? `?${params.toString()}` : "";
  return parseResponse(await fetch(`/api/stays${query}`));
}

export async function createStay(payload) {
  return parseResponse(
    await fetch("/api/stays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function cancelStay(stayId) {
  return parseResponse(
    await fetch(`/api/stays/${stayId}/cancel`, { method: "PUT" })
  );
}

export async function rescheduleStay(stayId, newDate) {
  return parseResponse(
    await fetch(`/api/stays/${stayId}/reschedule`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newDate }),
    })
  );
}

export async function fetchRescheduleHistory(stayId) {
  return parseResponse(await fetch(`/api/stays/${stayId}/history`));
}

export async function completeStay(stayId, loyaltyCode) {
  return parseResponse(
    await fetch(`/api/stays/${stayId}/complete`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(loyaltyCode ? { loyaltyCode } : {}),
    })
  );
}

export async function fetchDailyReport(date) {
  const params = date ? `?date=${encodeURIComponent(date)}` : "";
  return parseResponse(await fetch(`/api/reports/daily${params}`));
}
