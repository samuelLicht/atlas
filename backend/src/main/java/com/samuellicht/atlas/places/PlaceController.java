package com.samuellicht.atlas.places;

import com.samuellicht.atlas.places.PlaceDtos.PlaceCard;
import com.samuellicht.atlas.places.PlaceDtos.PlaceSummary;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/places")
public class PlaceController {

    private final PlaceService places;

    public PlaceController(PlaceService places) {
        this.places = places;
    }

    @GetMapping("/search")
    public List<PlaceSummary> search(@RequestParam("q") String query,
                                     @RequestParam(defaultValue = "es") String lang,
                                     @RequestParam(required = false) Double lat,
                                     @RequestParam(required = false) Double lng) {
        return places.search(query, lang, lat, lng);
    }

    @GetMapping("/reverse")
    public PlaceCard reverse(@RequestParam double lat,
                             @RequestParam double lng,
                             @RequestParam(defaultValue = "5") double zoom,
                             @RequestParam(defaultValue = "es") String lang) {
        return places.reverse(lat, lng, zoom, lang);
    }

    @GetMapping("/nearby")
    public List<PlaceSummary> nearby(@RequestParam double lat,
                                     @RequestParam double lng,
                                     @RequestParam(defaultValue = "5000") int radius,
                                     @RequestParam(required = false) String categories,
                                     @RequestParam(defaultValue = "es") String lang) {
        return places.nearby(lat, lng, radius, categories, lang);
    }

    @GetMapping("/{id}")
    public PlaceCard card(@PathVariable String id, @RequestParam(defaultValue = "es") String lang) {
        return places.card(id, lang);
    }
}
