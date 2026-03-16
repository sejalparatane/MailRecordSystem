package com.demo.MailReader;

import org.springframework.web.bind.annotation.*;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import jakarta.servlet.http.HttpServletRequest;

import java.io.IOException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.HashMap;
import java.util.Map;

@RestController
// Enhanced CORS configuration to allow all origins, headers, and methods
@CrossOrigin(origins = "*", allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.OPTIONS})
public class EmailController {

    private final EmailReaderService service;
    private final EmailRepository repository;
    private final EmailSenderService emailSenderService;
    
    // Directory where attachments are saved (Must match EmailReaderService)
    private final String ATTACHMENT_DIR = "E:/DownloadedAttachments/";

    public EmailController(EmailReaderService service, EmailRepository repository, 
                          EmailSenderService emailSenderService) {
        this.service = service;
        this.repository = repository;
        this.emailSenderService = emailSenderService;
        System.out.println("EmailController initialized with EmailSenderService: " + 
            (emailSenderService != null ? "YES" : "NO"));
    }

    // 1. Endpoint to trigger fetching emails from Gmail (Sync)
    @GetMapping("/read-mails")
    public String readMails() {
        return service.readEmails();
    }

    // 2. Endpoint to view saved emails from the Database
    @GetMapping("/view-db")
    public List<EmailEntity> viewDatabase() {
        return repository.findAll();
    }

    // [NEW] Endpoint to mark email as read in DB and Gmail
    @PostMapping("/mark-read/{id}")
    public void markAsRead(@PathVariable Long id) {
        service.markEmailAsRead(id);
    }

    // [NEW] Endpoint to move email to trash
    @PostMapping("/move-to-trash/{id}")
    public ResponseEntity<Map<String, Object>> moveToTrash(@PathVariable Long id) {
        Map<String, Object> response = new HashMap<>();
        try {
            EmailEntity email = repository.findById(id).orElse(null);
            if (email != null) {
                email.setTrashed(true); // Mark as trashed
                repository.save(email);
                response.put("status", "success");
                response.put("message", "Moved to trash");
                return ResponseEntity.ok(response);
            } else {
                response.put("status", "error");
                return ResponseEntity.status(404).body(response);
            }
        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
    
    // [NEW] Restore from trash
    @PostMapping("/restore-mail/{id}")
    public ResponseEntity<Map<String, Object>> restoreMail(@PathVariable Long id) {
        Map<String, Object> response = new HashMap<>();
        try {
            EmailEntity email = repository.findById(id).orElse(null);
            if (email != null) {
                email.setTrashed(false); // Unmark trash
                repository.save(email);
                response.put("status", "success");
                response.put("message", "Email restored to Inbox");
                return ResponseEntity.ok(response);
            }
            response.put("status", "error");
            response.put("message", "Email not found");
            return ResponseEntity.status(404).body(response);
        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    // [NEW] Permanently Delete email from Database
    @DeleteMapping("/delete-mail/{id}")
    public ResponseEntity<Map<String, Object>> deletePermanently(@PathVariable Long id) {
        Map<String, Object> response = new HashMap<>();
        try {
            if (repository.existsById(id)) {
                repository.deleteById(id); // Hard delete from MySQL
                response.put("status", "success");
                response.put("message", "Email permanently deleted");
                return ResponseEntity.ok(response);
            } else {
                response.put("status", "error");
                response.put("message", "Email not found");
                return ResponseEntity.status(404).body(response);
            }
        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
    
    // [NEW] Attachment Download Endpoint
    @GetMapping("/attachments/{fileName:.+}")
    public ResponseEntity<Resource> downloadAttachment(
            @PathVariable String fileName, 
            @RequestParam(defaultValue = "false") boolean view, // Check if viewing or downloading
            HttpServletRequest request) {
        try {
            Path filePath = Paths.get(ATTACHMENT_DIR).resolve(fileName).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists()) {
                String contentType = request.getServletContext().getMimeType(resource.getFile().getAbsolutePath());
                if (contentType == null) {
                    contentType = "application/octet-stream";
                }

                // Logic: 'inline' opens in browser, 'attachment' forces download
                String dispositionType = view ? "inline" : "attachment";

                return ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(contentType))
                        .header(HttpHeaders.CONTENT_DISPOSITION, dispositionType + "; filename=\"" + resource.getFilename() + "\"")
                        .body(resource);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (IOException ex) {
            return ResponseEntity.internalServerError().build();
        }
    }
    
    // Send reply endpoint - Using RequestParam for simplicity
    @PostMapping("/send-reply")
    public ResponseEntity<Map<String, Object>> sendReply(
            @RequestParam String toEmail,
            @RequestParam String subject,
            @RequestParam String body,
            @RequestParam Long emailId) {
        
        Map<String, Object> response = new HashMap<>();
        
        try {
            System.out.println("======= Processing Reply =======");
            System.out.println("To: " + toEmail);
            System.out.println("Subject: " + subject);
            System.out.println("Email ID: " + emailId);
            
            // Check if original email exists
            EmailEntity originalEmail = repository.findById(emailId).orElse(null);
            if (originalEmail == null) {
                System.out.println("ERROR: Original email not found with ID: " + emailId);
                response.put("status", "error");
                response.put("message", "Email not found");
                return ResponseEntity.status(404).body(response);
            }
            
            System.out.println("Found original email: " + originalEmail.getSubject());
            System.out.println("Original sender: " + originalEmail.getSender());
            
            // Send email AND save reply to database
            try {
                System.out.println("Sending email and saving reply record...");
                emailSenderService.sendReplyEmail(toEmail, subject, body, emailId);
                System.out.println("✓ Email sent and reply saved to database");
            } catch (Exception emailError) {
                System.out.println("⚠ Email sending failed: " + emailError.getMessage());
                // Still update original email status
            }
            
            // Update original email status to "Replied"
            originalEmail.setStatus("Replied");
            repository.save(originalEmail);
            System.out.println("✓ Original email status updated to 'Replied'");
            
            response.put("status", "success");
            response.put("message", "Reply sent and saved successfully");
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            System.out.println("ERROR: " + e.getMessage());
            e.printStackTrace();
            response.put("status", "error");
            response.put("message", "Error: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    // Test endpoint for EmailSenderService
    @PostMapping("/test-email")
    public ResponseEntity<Map<String, Object>> testEmail(@RequestParam String testEmail) {
        Map<String, Object> response = new HashMap<>();
        
        try {
            System.out.println("=== Testing EmailSenderService ===");
            System.out.println("Test email to: " + testEmail);
            
            if (emailSenderService == null) {
                response.put("status", "error");
                response.put("message", "EmailSenderService is null!");
                return ResponseEntity.status(500).body(response);
            }
            
            // Send test email
            emailSenderService.sendReplyEmail(
                testEmail, 
                "Test Email from MailReader Dashboard", 
                "This is a test email to verify email sending works.\n\n" +
                "Timestamp: " + new java.util.Date()
            );
            
            response.put("status", "success");
            response.put("message", "Test email sent successfully!");
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            System.out.println("Test email failed: " + e.getMessage());
            e.printStackTrace();
            response.put("status", "error");
            response.put("message", "Failed: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    // Keep the mark-replied endpoint separate
    @PostMapping("/mark-replied/{id}")
    public ResponseEntity<Map<String, Object>> markAsReplied(@PathVariable Long id) {
        Map<String, Object> response = new HashMap<>();
        
        try {
            // Find the email in repository
            EmailEntity email = repository.findById(id).orElse(null);
            if (email == null) {
                response.put("status", "error");
                response.put("message", "Email not found");
                return ResponseEntity.status(404).body(response);
            }
            
            // Update status to "Replied"
            email.setStatus("Replied");
            repository.save(email);
            
            response.put("status", "success");
            response.put("message", "Email marked as replied");
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", "Failed to update status: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
    
    // Test endpoint to verify CORS is working
    @PostMapping("/test-cors")
    public ResponseEntity<Map<String, Object>> testCors() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "CORS test successful!");
        response.put("timestamp", System.currentTimeMillis());
        return ResponseEntity.ok(response);
    }
    
    // Handle OPTIONS requests for CORS preflight
    @RequestMapping(value = "/send-reply", method = RequestMethod.OPTIONS)
    public ResponseEntity<Void> handleOptions() {
        return ResponseEntity.ok().build();
    }
    
    // Handle OPTIONS requests for other endpoints too
    @RequestMapping(value = "/mark-read/{id}", method = RequestMethod.OPTIONS)
    public ResponseEntity<Void> handleMarkReadOptions() {
        return ResponseEntity.ok().build();
    }
}