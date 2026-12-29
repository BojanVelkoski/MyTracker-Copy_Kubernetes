package bojan.mytracker.web.controller;

import bojan.mytracker.application.dto.DayDto;
import bojan.mytracker.application.dto.SummaryDayDto;
import bojan.mytracker.application.service.DateParser;
import bojan.mytracker.application.service.DayService;
import bojan.mytracker.web.security.AuthInterceptor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/days")
public class DayController {
    private final DayService dayService;

    public DayController(DayService dayService) {
        this.dayService = dayService;
    }

    @GetMapping
    public List<String> dates(@RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return dayService.datesWithContent(userId);
    }

    @GetMapping("/summary")
    public List<SummaryDayDto> summary(@RequestAttribute(AuthInterceptor.USER_ID) Long userId,
                                       @RequestParam int year, @RequestParam int month) {
        return dayService.summarizeMonth(userId, DateParser.month(year, month));
    }

    @GetMapping("/{date}")
    public DayDto get(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable String date) {
        return dayService.getDay(userId, DateParser.day(date));
    }

    @PutMapping("/{date}")
    public DayDto save(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable String date,
                       @RequestBody DayDto body) {
        return dayService.saveDay(userId, DateParser.day(date), body);
    }
}
