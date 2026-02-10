package com.todolist.service;

import org.springframework.stereotype.Service;

@Service
public class EmailService {

    public void sendDeadlineNotification(String to, String todoTitle, String dueDate) {
        // In a real app, this would use JavaMailSender
        // For this demo, we simulate it via backend logs and frontend notification
        // checks
        System.out.println("--------------------------------------------------");
        System.out.println("SIMULATING EMAIL TO: " + to);
        System.out.println("SUBJECT: Deadline Reminder: " + todoTitle);
        System.out.println("BODY: Don't forget! Your task '" + todoTitle + "' is due on " + dueDate);
        System.out.println("--------------------------------------------------");
    }
}
