package com.ipacas.exception;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public class BusinessRuleException extends RuntimeException {

    private final Map<String, String> fieldErrors;

    public BusinessRuleException(String message) {
        super(message);
        this.fieldErrors = Collections.emptyMap();
    }

    public BusinessRuleException(String field, String message) {
        super(message);
        Map<String, String> errors = new LinkedHashMap<>();
        if (field != null && !field.isBlank()) {
            errors.put(field, message);
        }
        this.fieldErrors = Collections.unmodifiableMap(errors);
    }

    public BusinessRuleException(String message, Map<String, String> fieldErrors) {
        super(message);
        if (fieldErrors == null || fieldErrors.isEmpty()) {
            this.fieldErrors = Collections.emptyMap();
        } else {
            this.fieldErrors = Collections.unmodifiableMap(new LinkedHashMap<>(fieldErrors));
        }
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
