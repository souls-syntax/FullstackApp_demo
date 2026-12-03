package com.testnexus.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private final JavaMailSender mailSender;
   
    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;
    
    @Value("${app.mail.from}")
    private String from;
    
    @Value("${app.frontend.url}")
    private String frontendUrl;
    
    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }
    
    public void sendCredentialsEmail(String name,
            String email,
            String password,
            String roleLabel) {
        if (!mailEnabled) {
            log.info("Email disabled. Skipping mail to {}", email);
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from);
            helper.setTo(email);
            helper.setSubject("Welcome to TestNexus - Your Account is Ready");
            String html = """
                    <html>
                    <body style="font-family:Arial,sans-serif">
                    <h2 style="color:#1976d2;">
                    Welcome to TestNexus
                    </h2>
                    <p>Hello <b>%s</b>,</p>
                    <p>Your <b>%s</b> account has been created successfully.</p>
                    <table cellpadding="8" cellspacing="0"
                    style="border-collapse:collapse;border:1px solid #ccc">
                    <tr>
                    <td><b>Name</b></td>
                    <td>%s</td>
                    </tr>
                    <tr>
                    <td><b>Email</b></td>
                    <td>%s</td>
                    </tr>
                    <tr>
                    <td><b>Temporary Password</b></td>
                    <td>%s</td>
                    </tr>
                    <tr>
                    <td><b>Role</b></td>
                    <td>%s</td>
                    </tr>
                    </table>
                    <br>
                    <p>
                    Login Here:
                    </p>
                    <a href="%s/login">
                    %s/login
                    </a>
                    <br><br>
                    <b>
                    Please change your password after your first login.
                    </b>
                    <br><br>
                    Regards,
                    <br>
                    <b>TestNexus Team</b>
                    </body>
                    </html>
                    """
                    .formatted(
                            name,
                            roleLabel,
                            name,
                            email,
                            password,
                            roleLabel,
                            frontendUrl,
                            frontendUrl);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Credentials email sent successfully to {}", email);
        } catch (Exception e) {
            log.error("Unable to send email to {}", email, e);
        }
    }
}