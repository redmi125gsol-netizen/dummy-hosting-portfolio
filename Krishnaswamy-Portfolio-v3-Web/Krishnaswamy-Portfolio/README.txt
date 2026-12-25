KRISHNASWAMY A  /  PORTFOLIO

OPEN THE PORTFOLIO
Extract the entire ZIP before you open it. Keep index.html, images and the
résumé together. Double-click index.html to preview the site in a browser.
The project galleries, red transition, résumé and links work without a server.
In this mode and on a static server such as VS Code Live Server, Submit saves
a draft on the visitor's device and offers an email link. The visitor needs
to send the email. The site cannot automatically publish emailed comments.

RECEIVE AND APPROVE COMMENTS
Use Node.js 18 or later. No npm install is needed.

1. On Windows, double-click Start-Portfolio.cmd. On other systems, open
   a terminal in this folder and run node portfolio-server.cjs
2. Open the address printed in that window. Normally it is
   http://127.0.0.1:5500/ . If the port is in use, the launcher prints
   another available port. Keep the server window open.
3. Submit a test comment under Reviews. It stays private until approved.
4. On Windows, double-click Review-Comments.cmd. On other systems, run
   node portfolio-server.cjs review in a second terminal.
5. Press A and Enter to approve or R and Enter to reject. Enter alone skips
   an item. Refresh the portfolio to see approved visitor comments below
   the six original sample reviews.

You can list published comments with node portfolio-server.cjs approved
and unpublish one with node portfolio-server.cjs remove ID
Replace ID with the identifier shown in the first command.

The server listens on this computer by default. The queue is stored outside
the website in .krishnaswamy-portfolio/comments under the user's home folder.
Both ZIP variants use the same queue by default. For hosting, run the server
on a Node host with persistent storage. Set HOST and PORT for your environment
and PORTFOLIO_DATA_DIR to a writable private directory outside the public
files. Use the moderation command on the server. A static upload alone has
no shared moderation queue.

PROJECTS
Hover over any project for an automatic preview. On touchscreens, swipe
across the project strip. Click or tap a project to read its story and see
its designs. Choose All Works in that view for the full catalogue, or
Explore All Works from the main page. Click a design to enlarge it. Use
the arrows or swipe to change designs. Close the viewer, then use the X
to return to the portfolio.
Escape closes the topmost view. Reduced-motion preferences are respected
by the slideshow and the red opening transition.

BEFORE PUBLISHING
The six restored cards are sample content from the supplied template.
Replace them with permissioned feedback before presenting them as real
testimonials. The unchanged portrait and résumé are from the supplied ZIP.

The 4.9/5 score is a fixed display value. The comment form collects text only.
