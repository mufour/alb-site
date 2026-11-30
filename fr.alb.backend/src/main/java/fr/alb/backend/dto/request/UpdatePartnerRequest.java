package fr.alb.backend.dto.request;

import fr.alb.backend.model.enums.PartnerType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdatePartnerRequest {
    
    @NotBlank
    private String name;

    private PartnerType type;

    private String websiteUrl;

    @Size(max = 3000, message = "La description du partenaire ne doit pas dépasser 3000 caractères.")
    private String description;

    private Long imageId;

    private Integer displayOrder;
}
