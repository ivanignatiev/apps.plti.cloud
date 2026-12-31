# Initial prompt

Build a solution with following goals and user stories: 

1. As a user I want to create a mind maps princpally for brainstorming usage and ideas structurization
Note:
- There is a central topic and child topics (topics are mind map nodes)
- They are connected with organic, tapered curves
- Each branch can have its own color, and all subitems are colored same style (in some gradient)


2. As a user for each sub branch I want to be able to precise a style
Note:
- Radiant mind map hierarchy
- Logic chart
- Tree chart
- Timeline
- Fishbone

3. As a user I want to be able to export mind map outline to Markdown file

4. As a user I want to be able to set an icon for each node from system emojies

5. As a user I want to be able to make a node a todo item
Note:
- If I create sub todo items, core todo item must show the progress

6. As a user I want to be able to add notes to a node

7. As a user I want to be able to create link (URL) nodes

8. As a user I want to be able to create floating topics (nodes)

9. As a user I want to be able to customize specific mind map style
Notes:
- Color schema

10. As a user I need heavy drag and drop features and multiple nodes selections and manipulations to move topic around and reconnect them

11. As a user I need cross-branch relationships

12. As a user I need summaries
Note:
- When I can selec multiple nodes and create a summary visualisation

13. As a user I need search feature

14. As a user I need navigation features
Note:
-  fit to screen feature
-  back to central topic

15. As a user I want to be able to collapse branches and sub branches to focus on specific topics

Technical notes:
- This application must be offline first single user self-contained HTML file
- Mind maps can be stored in JSON format in files .jmindmap
- Document and ensure JSON schema for .jmindmap
- For saving files ensure Save As dialog is open, so user can select destination directory where to save file
- Maximize inline edits and keyboard use
- Propose WYSIWYGs for text edits
- Name application Mindmap
- Application code is located in mindmap-plti-cloud/
- Web version output must be in mindmap-plti-cloud/dist/ folder
- Do not touch /human/ directories when needed track it with version control
- Add user documentation
- Esnure undo / redo functionality

Integration notes:
- Add common footer to web version as for apps-plti-cloud
- Add mindmap-plti-cloud to VS Code extension the same way as others
- Add mindmap-plti-cloud to apps-plti-cloud the same way as others
- Use common application style and design for mindmap-plti-cloud
- Update .gitignore if needed
- Ensure everything can be published under MIT license

# Iteration 1

Improve solution from following feedback:

- Collapse button on central topic is not very visible
- Tree chart must not be like an org chart, you can keep current version of tree chart as org chart, but redo tree chart more like a file system structure visualisation
- I want also some buttons showing to add subtopic or near topic when hover a node
- If there is many subitems Summary brases are not taking this into consideration for position and shown at the level of selected topics, so suitems overlay it
- Todo Progress is better show in % and some filling of some shape
- When I moving node, its branches and relationships stay in place, which is not feel natural for drag and drop
- It will be nices to separate a global style settings (1) from node and following branch style settings (2) for (2) it can be incorporated in Topic details
- Topic details could be opened when click on topic
- Emoji in Topic details also can be incorporated without need for additional dialog when inside topic details
- It is nice if I can also change the border style for specific nodes
- Web version will be hosted in https://mindmap.plti.cloud

No backward compatibility required for this stage for mindmap-plti-cloud


# Iteration 2

Improve solution from following feedback:

- In topic details selectors need to see some "icon" to visualize which option we select for branch layout and topic border (in case of inherit property show which value is inherited); same in map style sidebar.
- For siblings add button it is better to show it just under node.
- I also need to be able change the shape of node.
- I need be able to move relationship label.
- I need possiblity to start a new mindmap from 0 only with central topic.

No backward compatibility required for this stage for mindmap-plti-cloud

# Iteration 3

Improve solution from following feedback:

- Topics with relationship moves together, when each topics must be independent and arc and its label must adapt
- I need also selection tool, so I can select multiple nodes withmouse without keyboard
- I need color inheritance also
- Create a new node with latest topic settings (for shape and border)
- I need be able create my own color schema

No backward compatibility required for this stage for mindmap-plti-cloud
