package com.intellilearn.exception;

import org.springframework.http.HttpStatus;

public class GeminiKeyException extends RuntimeException {
    private final String code;
    private final HttpStatus status;

    public GeminiKeyException(String code, String message, HttpStatus status) {
        super(message);
        this.code = code;
        this.status = status;
    }

    public String getCode() {
        return code;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
