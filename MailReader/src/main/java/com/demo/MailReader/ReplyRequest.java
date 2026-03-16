package com.demo.MailReader;

public class ReplyRequest {
    private String toEmail;
    private String subject;
    private String body;
    private Long originalEmailId;
    
    // Getters and Setters
    public String getToEmail() { return toEmail; }
    public void setToEmail(String toEmail) { this.toEmail = toEmail; }
    
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    
    public Long getOriginalEmailId() { return originalEmailId; }
    public void setOriginalEmailId(Long originalEmailId) { this.originalEmailId = originalEmailId; }
}