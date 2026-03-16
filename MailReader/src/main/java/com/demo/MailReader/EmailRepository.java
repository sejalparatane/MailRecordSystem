package com.demo.MailReader;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List; // <--- Import this!

@Repository
public interface EmailRepository extends JpaRepository<EmailEntity, Long> {

    // CHANGE THIS LINE: Return a List instead of a single EmailEntity
    List<EmailEntity> findBySubjectAndSenderAndSendDate(String subject, String sender, String sendDate);
}