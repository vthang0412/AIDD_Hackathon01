package com.pawcare.service;

import com.pawcare.dto.CreateStayRequest;
import com.pawcare.dto.CompleteStayRequest;
import com.pawcare.dto.RescheduleStayRequest;
import com.pawcare.exception.ApiException;
import com.pawcare.model.KennelType;
import com.pawcare.model.RescheduleLog;
import com.pawcare.model.Stay;
import com.pawcare.model.StayStatus;
import com.pawcare.repository.RescheduleLogRepository;
import com.pawcare.repository.StayRepository;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class StayService {
  public static final int MAX_CAPACITY_PER_TYPE = 4;

  private final StayRepository stayRepository;
  private final RescheduleLogRepository rescheduleLogRepository;
  private final String configuredToday;

  public StayService(
      StayRepository stayRepository,
      RescheduleLogRepository rescheduleLogRepository,
      @Value("${pawcare.today:2026-12-20}") String configuredToday) {
    this.stayRepository = stayRepository;
    this.rescheduleLogRepository = rescheduleLogRepository;
    this.configuredToday = configuredToday;
  }

  public LocalDate getToday() {
    return LocalDate.parse(configuredToday);
  }

  public LocalDate parseStrictDate(String rawDate, String fieldName) {
    if (rawDate == null || !rawDate.matches("^\\d{4}-\\d{2}-\\d{2}$")) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " must be a valid YYYY-MM-DD date");
    }
    try {
      return LocalDate.parse(rawDate);
    } catch (DateTimeParseException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " is not a valid calendar date");
    }
  }

  public List<Stay> listStays(String statusFilter) {
    return listStays(statusFilter, null);
  }

  public List<Stay> listStays(String statusFilter, String petNameFilter) {
    List<Stay> stays = stayRepository.findAllByOrderByIdAsc();
    if (statusFilter != null && !statusFilter.isEmpty()) {
      StayStatus targetStatus;
      try {
        targetStatus = StayStatus.valueOf(statusFilter.trim().toUpperCase());
      } catch (IllegalArgumentException ex) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid stay status");
      }
      stays = stays.stream().filter(stay -> stay.getStatus() == targetStatus).toList();
    }
    if (petNameFilter != null && !petNameFilter.trim().isEmpty()) {
      String normalizedName = petNameFilter.trim().toLowerCase();
      stays = stays.stream()
          .filter(stay -> stay.getPetName().toLowerCase().contains(normalizedName))
          .toList();
    }
    return stays;
  }

  @org.springframework.transaction.annotation.Transactional
  public Stay cancelStay(Long stayId) {
    Stay stay = stayRepository.findById(stayId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Stay not found"));
    if (stay.getStatus() != StayStatus.BOOKED) {
      throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be cancelled");
    }
    stay.setStatus(StayStatus.CANCELLED);
    return stayRepository.save(stay);
  }

  public int calculateRescheduleFee(int totalPrice, int daysBefore) {
    if (daysBefore >= 3) return 0;
    if (daysBefore >= 1) return (totalPrice * 15 + 50) / 100;
    if (daysBefore == 0) return (totalPrice * 30 + 50) / 100;
    return -1;
  }

  @org.springframework.transaction.annotation.Transactional
  public Map<String, Object> rescheduleStay(Long stayId, RescheduleStayRequest request) {
    LocalDate today = getToday();
    LocalDate newDate = parseStrictDate(
        request == null ? null : request.getNewDate(), "newDate");
    if (newDate.isBefore(today)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "newDate cannot be before TODAY");
    }

    Stay stay = stayRepository.findById(stayId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Stay not found"));
    if (stay.getStatus() != StayStatus.BOOKED) {
      throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be rescheduled");
    }
    if (newDate.equals(stay.getCheckInDate())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "newDate must differ from checkInDate");
    }
    if (stay.getRescheduleCount() >= 2) {
      throw new ApiException(HttpStatus.CONFLICT, "Maximum reschedule limit (2) reached");
    }

    long daysBefore = ChronoUnit.DAYS.between(today, stay.getCheckInDate());
    if (daysBefore < 0) {
      throw new ApiException(HttpStatus.CONFLICT, "Cannot reschedule a stay whose check-in date has passed");
    }

    long usedCapacity = stayRepository.countByCheckInDateAndKennelTypeAndStatus(
        newDate, stay.getKennelType(), StayStatus.BOOKED);
    if (usedCapacity >= MAX_CAPACITY_PER_TYPE) {
      throw new ApiException(HttpStatus.CONFLICT, "No available kennels of this type on the new date");
    }

    int fee = calculateRescheduleFee(stay.getTotalPrice(), (int) daysBefore);
    LocalDate oldDate = stay.getCheckInDate();
    stay.setCheckInDate(newDate);
    stay.setRescheduleCount(stay.getRescheduleCount() + 1);
    stay.setTotalFee(stay.getTotalFee() + fee);
    Stay savedStay = stayRepository.save(stay);

    RescheduleLog log = new RescheduleLog();
    log.setStayId(stayId);
    log.setOldDate(oldDate);
    log.setNewDate(newDate);
    log.setDaysBefore((int) daysBefore);
    log.setFee(fee);
    log.setCreatedAt(today);
    rescheduleLogRepository.save(log);

    List<RescheduleLog> history =
        rescheduleLogRepository.findByStayIdOrderByIdAsc(stayId);
    return Map.of("stay", savedStay, "fee", fee, "history", history);
  }

  @org.springframework.transaction.annotation.Transactional
  public Stay completeStay(Long stayId, CompleteStayRequest request) {
    Stay stay = stayRepository.findById(stayId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Stay not found"));
    if (stay.getStatus() != StayStatus.BOOKED) {
      throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be completed");
    }

    LocalDate today = getToday();
    if (stay.getCheckInDate().isAfter(today)) {
      throw new ApiException(HttpStatus.CONFLICT, "Stay has not reached its check-in date");
    }

    String loyaltyCode = request == null || request.getLoyaltyCode() == null
        ? null : request.getLoyaltyCode().trim();
    int discount = 0;
    if (loyaltyCode != null && !loyaltyCode.isEmpty()) {
      if (!"PAW10".equals(loyaltyCode) || stay.getNights() < 2) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid loyaltyCode");
      }
      discount = Math.min((stay.getTotalPrice() * 10 + 50) / 100, 100000);
    }

    stay.setDiscount(discount);
    stay.setFinalAmount(stay.getTotalPrice() + stay.getTotalFee() - discount);
    stay.setStatus(StayStatus.COMPLETED);
    stay.setCompletedDate(today);
    return stayRepository.save(stay);
  }

  public List<RescheduleLog> getRescheduleHistory(Long stayId) {
    if (stayRepository.findById(stayId).isEmpty()) {
      throw new ApiException(HttpStatus.NOT_FOUND, "Stay not found");
    }
    return rescheduleLogRepository.findByStayIdOrderByIdAsc(stayId);
  }

  public Map<String, Object> getDailyReport(String rawDate) {
    LocalDate date = parseStrictDate(rawDate, "date");
    long smallBooked = stayRepository.countByCheckInDateAndKennelTypeAndStatus(
        date, KennelType.SMALL, StayStatus.BOOKED);
    long largeBooked = stayRepository.countByCheckInDateAndKennelTypeAndStatus(
        date, KennelType.LARGE, StayStatus.BOOKED);

    List<Stay> completed =
        stayRepository.findByCompletedDateAndStatus(date, StayStatus.COMPLETED);
    int totalPrice = completed.stream().mapToInt(Stay::getTotalPrice).sum();
    int totalFee = completed.stream().mapToInt(Stay::getTotalFee).sum();
    int discount = completed.stream().mapToInt(Stay::getDiscount).sum();
    int finalAmount = completed.stream().mapToInt(Stay::getFinalAmount).sum();

    return Map.of(
        "date", date.toString(),
        "capacity", Map.of(
            "small", Map.of("booked", smallBooked, "available", 4 - smallBooked),
            "large", Map.of("booked", largeBooked, "available", 4 - largeBooked)),
        "revenue", Map.of(
            "count", completed.size(),
            "totalPrice", totalPrice,
            "totalFee", totalFee,
            "discount", discount,
            "finalAmount", finalAmount));
  }

  public Stay createStay(CreateStayRequest request) {
    if (request == null || request.getPetName() == null || request.getPetName().isBlank()
        || request.getOwnerName() == null || request.getOwnerName().isBlank()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "petName and ownerName are required");
    }
    KennelType kennelType;
    try {
      kennelType = KennelType.valueOf(request.getKennelType());
    } catch (Exception ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "kennelType must be SMALL or LARGE");
    }
    LocalDate checkInDate = parseStrictDate(request.getCheckInDate(), "checkInDate");
    if (checkInDate.isBefore(getToday())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot book a date in the past");
    }
    if (request.getNights() == null || request.getNights() < 1 || request.getNights() > 30) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "nights must be between 1 and 30");
    }
    long usedCapacity = stayRepository.countByCheckInDateAndKennelTypeAndStatus(
        checkInDate, kennelType, StayStatus.BOOKED);
    if (usedCapacity >= MAX_CAPACITY_PER_TYPE) {
      throw new ApiException(HttpStatus.CONFLICT, "No available kennels for this date");
    }

    Stay stay = new Stay();
    stay.setPetName(request.getPetName().trim());
    stay.setOwnerName(request.getOwnerName().trim());
    stay.setKennelType(kennelType);
    stay.setCheckInDate(checkInDate);
    stay.setNights(request.getNights());
    stay.setTotalPrice(kennelType.getPricePerNight() * request.getNights());
    stay.setStatus(StayStatus.BOOKED);
    return stayRepository.save(stay);
  }
}
