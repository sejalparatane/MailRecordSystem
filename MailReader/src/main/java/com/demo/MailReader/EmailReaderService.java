package com.demo.MailReader;

import jakarta.mail.*;
import jakarta.mail.internet.MimeBodyPart;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.util.List;
import java.util.Properties;

@Service
public class EmailReaderService {

    @Value("${mail.imap.host}")
    private String host;

    @Value("${mail.imap.user}")
    private String user;

    @Value("${mail.imap.password}")
    private String password;

    private final String SAVE_DIRECTORY = "E:/DownloadedAttachments/";
    private final EmailRepository repository;

    public EmailReaderService(EmailRepository repository) {
        this.repository = repository;
    }

    public String readEmails() {
        try {
            File saveDir = new File(SAVE_DIRECTORY);
            if (!saveDir.exists()) saveDir.mkdirs();

            Properties props = new Properties();
            props.put("mail.store.protocol", "imaps");

            Session session = Session.getInstance(props);
            Store store = session.getStore("imaps");
            store.connect(host, user, password);

            Folder inbox = store.getFolder("INBOX");
            inbox.open(Folder.READ_WRITE); // Read/Write to manage flags

            Message[] messages = inbox.getMessages(); 
            if (messages.length == 0) {
                inbox.close(false);
                store.close();
                return "No emails found in Inbox!";
            }

            int newCount = 0;
            int updatedCount = 0;

            for (Message msg : messages) {
                String subject = msg.getSubject();
                String sender = (msg.getFrom() != null && msg.getFrom().length > 0) ? msg.getFrom()[0].toString() : "Unknown";
                String sendDate = msg.getSentDate().toString();
                
                // 1. Determine Status based on Gmail Flag
                boolean isReadInGmail = msg.isSet(Flags.Flag.SEEN);
                
                // Find existing email in DB
                List<EmailEntity> existingEmails = repository.findBySubjectAndSenderAndSendDate(subject, sender, sendDate);
                EmailEntity existingEmail = existingEmails.isEmpty() ? null : existingEmails.get(0);

                if (existingEmail != null) {
                    // --- STATUS UPDATE LOGIC ---
                    String currentDbStatus = existingEmail.getStatus();
                    String newStatus = currentDbStatus;

                    if (!isReadInGmail) {
                        // CASE 1: Gmail says Unread. DB must match.
                        newStatus = "Unread";
                    } else {
                        // CASE 2: Gmail says Read.
                        // If DB is already "Replied", KEEP IT as "Replied".
                        // Otherwise, mark as "Read".
                        if ("Replied".equals(currentDbStatus)) {
                            newStatus = "Replied";
                        } else {
                            newStatus = "Read";
                        }
                    }

                    // Save only if status changed
                    if (!newStatus.equals(currentDbStatus)) {
                        existingEmail.setStatus(newStatus);
                        repository.save(existingEmail);
                        updatedCount++;
                    }
                } else {
                    // --- SAVE NEW EMAIL ---
                    EmailEntity newEmail = new EmailEntity();
                    newEmail.setSubject(subject);
                    newEmail.setSender(sender);
                    newEmail.setSendDate(sendDate);
                    
                    // Initial status strictly based on Gmail
                    newEmail.setStatus(isReadInGmail ? "Read" : "Unread"); 
                    
                    if(msg.getAllRecipients() != null && msg.getAllRecipients().length > 0) {
                        newEmail.setReceiver(msg.getAllRecipients()[0].toString());
                    }

                    Object content = msg.getContent();
                    if (content instanceof Multipart) {
                        processMultipart((Multipart) content, newEmail);
                    } else if (content instanceof String) {
                        newEmail.setBody((String) content);
                    }
                    
                    repository.save(newEmail);
                    newCount++;

                    // CRITICAL: Accessing content (msg.getContent) marks email as READ in Gmail.
                    // If it was originally UNREAD, we must set it back to UNREAD.
                    if (!isReadInGmail) {
                        msg.setFlag(Flags.Flag.SEEN, false);
                    }
                }
            }

            inbox.close(false);
            store.close();
            return "Sync Success: " + newCount + " new, " + updatedCount + " updated.";

        } catch (Exception e) {
            e.printStackTrace();
            return "Error: " + e.getMessage();
        }
    }

    public void markEmailAsRead(Long id) {
        try {
            EmailEntity email = repository.findById(id).orElse(null);
            if (email == null) return;

            // Only update DB status if it is currently "Unread".
            // Do NOT overwrite "Replied" status.
            if ("Unread".equals(email.getStatus())) {
                email.setStatus("Read");
                repository.save(email);
            }

            Properties props = new Properties();
            props.put("mail.store.protocol", "imaps");
            Session session = Session.getInstance(props);
            Store store = session.getStore("imaps");
            store.connect(host, user, password);

            Folder inbox = store.getFolder("INBOX");
            inbox.open(Folder.READ_WRITE);

            Message[] messages = inbox.getMessages();
            for (Message msg : messages) {
                String msgDate = msg.getSentDate().toString();
                String msgSubject = msg.getSubject();

                if (msgDate.equals(email.getSendDate()) && 
                   (msgSubject == null || msgSubject.equals(email.getSubject()))) {
                    msg.setFlag(Flags.Flag.SEEN, true); // Mark Read in Gmail
                    break; 
                }
            }

            inbox.close(false);
            store.close();

        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void processMultipart(Multipart multipart, EmailEntity email) throws Exception {
        for (int i = 0; i < multipart.getCount(); i++) {
            BodyPart bodyPart = multipart.getBodyPart(i);

            if (Part.ATTACHMENT.equalsIgnoreCase(bodyPart.getDisposition()) || 
               (bodyPart.getFileName() != null && !bodyPart.getFileName().isEmpty())) {
                
                String fileName = bodyPart.getFileName();
                // Simple sanitization to avoid path issues
                fileName = fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
                
                String filePath = SAVE_DIRECTORY + System.currentTimeMillis() + "_" + fileName; 
                ((MimeBodyPart) bodyPart).saveFile(filePath);
                
                // --- UPDATE: Append multiple attachments with semicolons ---
                String currentNames = email.getAttachmentName();
                String currentPaths = email.getAttachmentPath();

                if (currentNames == null || currentNames.isEmpty()) {
                    email.setAttachmentName(fileName);
                    email.setAttachmentPath(filePath);
                } else {
                    email.setAttachmentName(currentNames + ";" + fileName);
                    email.setAttachmentPath(currentPaths + ";" + filePath);
                }
                
            } else if (bodyPart.isMimeType("text/plain")) {
                email.setBody(bodyPart.getContent().toString());
            } else if (bodyPart.isMimeType("text/html") && email.getBody() == null) {
                email.setBody(bodyPart.getContent().toString());
            } else if (bodyPart.getContent() instanceof Multipart) {
                processMultipart((Multipart) bodyPart.getContent(), email);
            }
        }
    }
}