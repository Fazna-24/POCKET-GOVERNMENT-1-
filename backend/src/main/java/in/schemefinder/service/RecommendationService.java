package in.schemefinder.service;

import in.schemefinder.model.Scheme;
import lombok.Data;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class RecommendationService {

    @Data
    public static class RecommendationRequest {
        private Integer age;
        private String gender;
        private String state;
        private Double income;
        private String occupation;
        private String category;
    }

    @Data
    public static class RecommendationResult {
        private Scheme scheme;
        private Integer score;

        public RecommendationResult(Scheme scheme, Integer score) {
            this.scheme = scheme;
            this.score = score;
        }
    }

    public List<RecommendationResult> getRecommendations(RecommendationRequest profile, List<Scheme> allSchemes) {
        List<RecommendationResult> results = new ArrayList<>();

        for (Scheme s : allSchemes) {
            if (!"ACTIVE".equalsIgnoreCase(s.getStatus())) {
                continue;
            }

            int score = 50; // base score

            // 1. Regional State Match
            if (s.getState() != null && !"All".equalsIgnoreCase(s.getState())) {
                if (s.getState().equalsIgnoreCase(profile.getState())) {
                    score += 25;
                } else {
                    continue; // state mismatch, bypass
                }
            } else {
                score += 15; // Central applicable everywhere
            }

            // 2. Gender Matcher
            if (s.getGender() != null && !"All".equalsIgnoreCase(s.getGender())) {
                if (s.getGender().equalsIgnoreCase(profile.getGender())) {
                    score += 15;
                } else {
                    continue; // bypass
                }
            } else {
                score += 5;
            }

            // 3. Category Matcher
            if (s.getCategory() != null && !"All".equalsIgnoreCase(s.getCategory())) {
                if (s.getCategory().equalsIgnoreCase(profile.getCategory())) {
                    score += 20;
                } else {
                    continue;
                }
            } else {
                score += 10;
            }

            // 4. Family Income Limits
            if (s.getIncomeLimit() != null) {
                if (profile.getIncome() <= s.getIncomeLimit()) {
                    score += 15;
                } else {
                    continue; // too rich
                }
            }

            // 5. Age Limits
            if (s.getAgeLimit() != null && s.getAgeLimit() > 0) {
                if (profile.getAge() <= s.getAgeLimit()) {
                    score += 10;
                } else {
                    continue; // bypass
                }
            }

            int finalScore = Math.min(score, 100);
            results.add(new RecommendationResult(s, finalScore));
        }

        // Sort by final matches score descending
        return results.stream()
                .sorted((a, b) -> b.getScore().compareTo(a.getScore()))
                .collect(Collectors.toList());
    }
}
