package com.growtogether.schedule.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.growtogether.schedule.ChildReaction;
import tools.jackson.databind.JsonNode;

public record ScheduleReactionRequest(ChildReaction childReaction) {
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static ScheduleReactionRequest from(JsonNode input) {
        if (!input.isObject() || !input.has("childReaction")) {
            throw new IllegalArgumentException("childReaction is required; use null to clear it");
        }
        JsonNode value = input.get("childReaction");
        if (value.isNull()) return new ScheduleReactionRequest(null);
        if (!value.isString()) throw new IllegalArgumentException("childReaction must be a string or null");
        return new ScheduleReactionRequest(ChildReaction.valueOf(value.stringValue()));
    }
}
