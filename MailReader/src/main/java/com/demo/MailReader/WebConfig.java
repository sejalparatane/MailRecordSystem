package com.demo.MailReader;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // This maps the URL path "/attachments/**" to your local folder on disk
        registry.addResourceHandler("/attachments/**")
                .addResourceLocations("file:///E:/DownloadedAttachments/");
    }
}