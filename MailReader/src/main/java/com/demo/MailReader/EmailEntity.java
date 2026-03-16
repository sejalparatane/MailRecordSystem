package com.demo.MailReader;

import jakarta.persistence.*;

@Entity
@Table(name = "emails")
public class EmailEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String subject;
    private String sender;
    private String receiver;
    private String sendDate;
    
    // Stores "Read", "Unread", or "Replied"
    private String status; 

    // [NEW] CRITICAL FIELD FOR TRASH FEATURE
    private boolean trashed = false;

    @Column(columnDefinition = "LONGTEXT")
    private String body;

    private String attachmentName;
    private String attachmentPath;

    // --- Getters and Setters ---

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public String getSender() { return sender; }
    public void setSender(String sender) { this.sender = sender; }

    public String getReceiver() { return receiver; }
    public void setReceiver(String receiver) { this.receiver = receiver; }

    public String getSendDate() { return sendDate; }
    public void setSendDate(String sendDate) { this.sendDate = sendDate; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    // [NEW] Getters/Setters for Trash
    public boolean isTrashed() { return trashed; }
    public void setTrashed(boolean trashed) { this.trashed = trashed; }

    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }

    public String getAttachmentName() { return attachmentName; }
    public void setAttachmentName(String attachmentName) { this.attachmentName = attachmentName; }

    public String getAttachmentPath() { return attachmentPath; }
    public void setAttachmentPath(String attachmentPath) { this.attachmentPath = attachmentPath; }
}