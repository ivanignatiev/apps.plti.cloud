# Initiation

Build a solution with following goals and user stories: 

User needs to ensure that meeting agenda is planned and total meeting time does not exceed planned time or become shorter.

User is meeting orginizer.

1. As a user I want to start a meeting with title, description and times or total time.

2. As a user I want to list meeting agenda as numbered list, so I can reference each adenda item easily.
Note:
- I need hierarchical agenda, subitems must be decimals: 1.1, 1.1.1, etc.
- I need possibility to add agenda items with Enter and ident them with Tab.

3. As a user I want to pricese a target time for each agenda item and have a dedicated timer for each item.
Notes:
- Each item timer consumes time from meeting target timer

4. As a user I want meeting participants be focused on current item
Notes:
- I want to see current item with title and current item time togethe with global meeting time on top

5. As a user I want to stop item times when topic is covered and go to the agenda item
Notes:
- I need color coding to understand which agenda items are covered, which agenda items is current and future agenda items
- If there is time warning on current item, I want all item in agenda change color.

6. As a user I need an indication when item take more time then planned
Note:
- Target time is indication and not hard stopper
- When time is reaching closely to target it must be indicated with color
- Over time must be indicated with another color

7. As a user I need to add meeting minutes which I will share with others
Note:
- I need separated it to sections: information, decisions,  action items, next steps, misc

8. As a user I want to collaborate with meeting participants on agenda items and meetings minutes
Notes:
- I want to be able to save all state in JSON file and open multiple meetings
- Others can receive this file and see the state it was saved

9. As a user I need to see meeting report
Note:
- Any user can see meeting report with all elements: title, description, agenda (with times and statuses), meeting minutes  

10. Technical Note:
- This timer must be a self-contained single HTML file.
- Ensure it can be publiched to a public repository with MIT license, add basic README and USER GUIDE.
- I need WYSIWYGs for each text edits (meeting minutes, agenda items, meeting title, meeting description).
- I want easy edit meeting agenda, meeting title and other elements with inline edits (minimize edit dialogs).
- I need to be able to reset and clear agenda and meeting minutes.
- Make final build and output to dist/ folder.
- Do this application in the same style as applications in apps-plti-cloud
- Do not modify anything in human/ folder.

# Iteration 1

Apply improvements based on user feedback:

- When I export to JSON open Save As dialog so I can choose the destination folder for the file exported.
- If I want multiline agenda item I need to be able to use Shift + Enter
- When I change meeting date it is too many clicks, you can open calendar tool directly
- In meeting minutes there is an issue there is no space between text editor bottom border and section bottom border

No backward compatibility required and project is still in development.
