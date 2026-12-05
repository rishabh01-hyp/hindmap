package com.hindmap.planner.trip;

import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import static com.hindmap.planner.trip.PlannerModel.*;

@RestController
@RequestMapping("/api/v1/plans")
public class TripPlannerController {
    private final TripPlanner planner = new TripPlanner(DemoRoutes.ROUTES);

    @GetMapping("/demo")
    Demo demo() {
        return DemoRoutes.demo();
    }

    @PostMapping("/preview")
    Preview preview(@RequestBody Request request) {
        return planner.preview(request);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Conflict invalidPlan(IllegalArgumentException error) {
        return new Conflict("INVALID_TRIP", error.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Conflict invalidJson() {
        return new Conflict("INVALID_TRIP", "Check the trip values and submit the form again.");
    }
}
