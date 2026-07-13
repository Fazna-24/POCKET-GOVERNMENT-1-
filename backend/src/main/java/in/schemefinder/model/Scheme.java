package in.schemefinder.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "schemes")
public class Scheme {
    @Id
    private String id;

    @Indexed(unique = true)
    private String schemeId;

    private String schemeName;
    private String description;
    private String ministry;
    private String state;
    private String category;
    private String eligibility;
    private String benefits;
    private String applicationLink;
    private List<String> documentsRequired;
    private Double incomeLimit;
    private Integer ageLimit;
    private String gender;
    private String status; // ACTIVE, INACTIVE, SUSPENDED
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
