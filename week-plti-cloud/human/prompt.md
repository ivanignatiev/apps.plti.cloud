# Promt for Weekly Planner

Generated with GPT 6.3 Astra in HIGH mode in Codex CLI.

## Initial Prompt

Build a solution with following goals and user stories:

User needs an offline-first tool to plan his week very quickly.

1. As a user I need an only one week calendar.  
    Note:  
   - I need to be able to select first week day (Monday by default), enter week number and first week day date, so everything else is filled automatically. 
   - If I plan another week, I save current week, reset the plan and plan a new week from scratch or from loded file.  
	
2. As a user  I want to block time in this calendar, so I can create a planning sceleton for my week activities.  
    Note:  
   - I need to block timeslots only for configured week, no future planning.  
   - I want a visible zone from 6:30am up to 00:00am with 15 min timeslots.  
   - I want to be able to switch between 12/24 hours mode (24h mode by default).  
   - I want block time by selecting timeblocks in calendar as in Microsoft Outlook, so when create time block dialog is open, it has date and time range.  
   - I want for each blocked time I want precise name and description.  
   - I need enough space for description, so I can put meeting notes or other information.  
	
3. As a user I want to be able to configure repeated time blocking.  
    Note:
   - I want be able to provide dedicated notes for each instance of repeated time block.  
  
4. As a user I want to be able to change status from Planned to Done.  
5. As a user I want to be able to add weekly notes.  
    Note:
   - I need one place to manage everythings, so calendar and notes must be in the same page.

6. As a user I want to associate a color with each time block, and I want to label that color
    Note:
   - I want that UI propose me some default list of colors with their labels

7. As a user I want to select a week day and get printable version of daily plan
    Note:
   - I want events in time order with their full description, well colored.

8. As a user I am taking notes actively, so I need a WYSIWYG editors for each description, daily note or weekly note
    Note:
   - I want standard formating (fornt formats, lists).
   - I want be able to add links and identify link automaticaly when they are writted.
   - I want a todo list style when I can check completed subtasks.

9. As a user I want to have a dynamic weekly report which contain all time blocks with their statuses and descriptions, all daily notes and all weekly notes, well colored.
    Note: 
   - I want dedicated notes for each repeated time block be shown in weekly report.

10.  Techinical note:
     - As a solution for offline-first weekly planner, could be a system which build a single self-contained HTML file which can work with local state, save and load state in local files.
     - Specification of this file format must be documented and documentation maintened, if any change.
     - State must contain all data: time bocks, notes, statuses, descriptions, colors and their labels etc.
     - To ensure quick planning, UI must be minimal with minimal fields required.
     - Ensure it can be publiched to a public repository with MIT license, add basic README and USER GUIDE.

## Feedback Iteration 2

Apply improvements based on user feedback:

    - You can create a better selector for categories by showing color directly in selector
    - Planned or Done could be just a checkbox in Edit block dialog
    - Minimal block is 15 min, when I just click on calendar it must create a 15 min block
    - I must be able to delete default categories as well, as it is related to current week state only
    - I want be able to reset and clean all week blocks
    - I want to be able to resize time blocks
    - Selectors arrows are very tiny and not well aligned
    - I need to edit which days block repeates

No backward compatibility required and project is still in development.

## Feedback Iteration 3

Apply improvements based on user feedback:

    - I need all day blocks
    - I need to create a new category from categories selector
    - I want to move blocks around week with my mouse
    - I need to create a new category from categories selector
    - I want to move blocks around week with my mouse
    - I do not see all categories all the time make this block colapsable (and collapsed by default) to give more space to notes, keep color disribution visible with labels and hours showing when mouse hovers the line
    - I need more compact headers, currently it is taking 2 lines : title and main menu and calendar configurations and buttons - optimize this to give more space to calendar itself 

No backward compatibility required and project is still in development.
