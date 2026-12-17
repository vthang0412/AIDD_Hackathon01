package com.pawcare.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.pawcare.exception.ApiException;
import com.pawcare.model.Stay;
import com.pawcare.model.StayStatus;
import com.pawcare.repository.RescheduleLogRepository;
import com.pawcare.repository.StayRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class StayServiceTest {
  private final StayRepository stayRepository = mock(StayRepository.class);
  private final RescheduleLogRepository rescheduleLogRepository = mock(RescheduleLogRepository.class);
  private final StayService stayService =
      new StayService(stayRepository, rescheduleLogRepository, "2026-12-20");

  @Test
  void filtersByTrimmedCaseInsensitivePetNameAndStatus() {
    Stay milo = new Stay();
    milo.setId(1L);
    milo.setPetName("Milo");
    milo.setStatus(StayStatus.BOOKED);
    Stay bong = new Stay();
    bong.setId(2L);
    bong.setPetName("Bong");
    bong.setStatus(StayStatus.BOOKED);
    when(stayRepository.findAllByOrderByIdAsc()).thenReturn(List.of(milo, bong));

    List<Stay> result = stayService.listStays("BOOKED", " milo ");

    assertEquals(List.of(milo), result);
  }

  @Test
  void rejectsUnknownStatusFilterWithBadRequest() {
    ApiException exception = assertThrows(
        ApiException.class,
        () -> stayService.listStays("UNKNOWN", null));

    assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
  }

  @Test
  void calculatesRescheduleFeesByNoticePeriod() {
    assertEquals(0, stayService.calculateRescheduleFee(400000, 3));
    assertEquals(60000, stayService.calculateRescheduleFee(400000, 2));
    assertEquals(120000, stayService.calculateRescheduleFee(400000, 0));
  }
}
