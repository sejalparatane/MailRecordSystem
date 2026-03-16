package com.demo.MailReader;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import jakarta.mail.*;
import jakarta.mail.internet.*;
import java.util.Properties;

@Service
public class EmailSenderService {

    @Value("${mail.imap.user}")
    private String username;
    
    @Value("${mail.imap.password}")
    private String password;
    
    private final EmailRepository emailRepository;
    
    public EmailSenderService(EmailRepository emailRepository) {
        this.emailRepository = emailRepository;
    }

    public void sendReplyEmail(String toEmail, String subject, String body, Long originalEmailId) throws Exception {
        try {
            System.out.println("=== Sending Reply Email ===");
            
            Properties props = new Properties();
            props.put("mail.smtp.auth", "true");
            props.put("mail.smtp.starttls.enable", "true");
            props.put("mail.smtp.host", "smtp.gmail.com");
            props.put("mail.smtp.port", "587");
            props.put("mail.smtp.ssl.trust", "smtp.gmail.com");
            
            Session session = Session.getInstance(props, new Authenticator() {
                protected PasswordAuthentication getPasswordAuthentication() {
                    return new PasswordAuthentication(username, password);
                }
            });
            
            Message message = new MimeMessage(session);
            message.setFrom(new InternetAddress(username));
            message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(toEmail));
            message.setSubject(subject);
            message.setText(body);
            
            Transport.send(message);
            
            System.out.println("✓ Email sent successfully to: " + toEmail);
            
            // Note: We are deliberately NOT saving this as a new row in the database,
            // per your requirement to avoid creating duplicate "Sent" rows.
            
        } catch (MessagingException e) {
            System.err.println("✗ Error sending email: " + e.getMessage());
            e.printStackTrace();
            throw new Exception("Failed to send email: " + e.getMessage());
        }
    }
    
    public void sendReplyEmail(String toEmail, String subject, String body) throws Exception {
        sendReplyEmail(toEmail, subject, body, null);
    }
}