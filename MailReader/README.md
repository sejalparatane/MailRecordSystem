\# MailReader - Spring Boot Email Attachment Downloader



A Spring Boot application that connects to a Gmail account via IMAP, reads emails, saves metadata to an H2 database, and automatically downloads attachments to a local directory.



\## 🚀 Features

\- \*\*IMAP Connection:\*\* Connects securely to Gmail using App Password.

\- \*\*Attachment Downloading:\*\* Detects and downloads attachments (Images, PDFs, etc.) to a local folder.

\- \*\*Database Storage:\*\* Saves Email Subject, Sender, Receiver, Date, Body, and Attachment Path to H2 Database.

\- \*\*REST APIs:\*\* Simple endpoints to trigger the process and view data.



\## 🛠️ Tech Stack

\- Java 17

\- Spring Boot 3.x

\- Spring Data JPA

\- Jakarta Mail (JavaMail)

\- H2 In-Memory Database



\## ⚙️ Configuration

Open `src/main/resources/application.properties` and update your credentials:



```properties

mail.imap.host=imap.gmail.com

mail.imap.port=993

mail.imap.user=YOUR\_EMAIL@gmail.com

mail.imap.password=YOUR\_APP\_PASSWORD



----------------------------------------------------



Note: For mail.imap.password, use a Google App Password, not your regular login password.

📂 Local StorageBy default, attachments are saved to:E:/DownloadedAttachments/(You can change this path in EmailReaderService.java)



🏃‍♂️ How to Run

1.Clone this repository or download the code.

2.Update the application.properties with your email credentials.

3.Run the application as a Spring Boot App.

4.Open your browser and use the following endpoints:



&nbsp;  Action,                   URL,                                            Description

Trigger Reading,   http://localhost:9191/read-mails,   "Connects to Gmail, reads the latest email, and saves attachments."

View Data,         http://localhost:9191/view-db,       Displays saved email records and attachment paths in JSON format.



