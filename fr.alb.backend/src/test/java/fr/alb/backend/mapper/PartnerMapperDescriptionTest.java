package fr.alb.backend.mapper;

import fr.alb.backend.dto.request.CreatePartnerRequest;
import fr.alb.backend.dto.request.UpdatePartnerRequest;
import fr.alb.backend.model.entity.Partner;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PartnerMapperDescriptionTest {

    private final PartnerMapper mapper = new PartnerMapper();

    @Test
    void descriptionIsStoredWhenCreatingAndReturnedInResponse() {
        var request = new CreatePartnerRequest();
        request.setName("Association locale");
        request.setDescription("Association sportive de proximité.");
        Partner partner = mapper.toEntity(request);

        assertEquals("Association sportive de proximité.", partner.getDescription());
        assertEquals("Association sportive de proximité.", mapper.toResponse(partner).getDescription());
    }

    @Test
    void updateChangesPartnerDescription() {
        Partner partner = new Partner();
        partner.setDescription("Ancien texte");
        var request = new UpdatePartnerRequest();
        request.setName("Association locale");
        request.setDescription("Nouveau texte");

        mapper.updateEntity(request, partner);

        assertEquals("Nouveau texte", partner.getDescription());
    }
}
