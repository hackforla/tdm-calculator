# TDM Calculator

Traffic Demand Management (TDM) Calculator tool. DTLA Hack for LA is partnering with the city of Los Angeles (City) through the Los Angeles Department of Transportation (LADOT) and Los Angeles Department of City Planning (LACP) to develop this tool to help planners at LADOT and real estate developers calculate how to meet some of Los Angeles’s Mobility Plan 2035 goals.

Transportation demand management (TDM) is a defined set of strategies aimed at maximizing traveler choices while also improving mobility, reducing congestion, vehicle miles traveled, greenhouse gas emissions, and air pollution. For our project purposes, we are creating a TDM Calculator tool in order to help real estate developers learn how to pass their development plans through the City, with visible calculations showing based on their development plans.

## Project context

To start construction on a building in the City of Los Angeles, real estate developers are required to submit a proposal of their development plan to the City for review and must meet certain criteria in order to be approved. Currently, the process for getting approved to build plans (on a super high level, steps may vary) goes like this:

- Real estate developer submits a development proposal.
- City manually checks criteria through manual review.
- If it meets the criteria, the City "approves" the plan.
- If it doesn't, real estate developer is able to request a meeting for further review and discussion. Otherwise, the plan is rejected.

Real estate developers currently don't have any way to understand where their development plans are getting rejected. The TDM Calculator will be created in order to give them more visibility into how to get their development plans approved and, more importantly, get fined less for following City building criteria.

The City will benefit by having more time to review edge cases for building development plans, while being able to approve plans that fit criteria with more ease and less hassle.

[LADOT New Requirements for Sustainable Developments](https://ladot.lacity.org/businesses/development-review#new-requirements-for-sustainable-developments)

[LA Mobility Plan 2035](https://planning.lacity.org/documents/policy/mobilityplnmemo.pdf)

[Hack for LA Code of Conduct](https://github.com/hackforla/codeofconduct)

### Technology Used

- [HTML](https://developer.mozilla.org/en-US/docs/Web/HTML)
- [CSS](https://developer.mozilla.org/en-US/docs/Web/CSS) / [How CSS Works](https://developer.mozilla.org/en-US/docs/Learn/CSS/Introduction_to_CSS/How_CSS_works) / [MDN Resources](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Language_Resources)
- Client and Server Programming Language: [JavaScript](https://www.ecma-international.org/ecma-262/6.0/) / [Introduction](http://javascript.info/)
- Web Server Runtime: [Node](https://nodejs.org/en/)
- Web API Server Library: [Express](https://expressjs.com/)
- Client JavaScript Library: [React](https://reactjs.org/)
- Build Tool for Client Application: [Vite](https://vite.dev/)
- JavaScript Unit Test Framework: [Jest](https://jestjs.io/)
- Database Engine: [Microsoft SQL Server](http://www.sqlservertutorial.net/) / [Tutorial](http://www.sqlservertutorial.net/)

### If you need to create an issue to report a bug, and you are not on the team
- [Join the team](https://github.com/hackforla/tdm-calculator/wiki/Joining-the-TDM-Calculator--Team) on the Hack for LA Slack channel (#tdm-calculator), or at our weekly hack night on Tuesdays in [Hack for LA](https://www.hackforla.org/)!

## How to Contribute
- To contribute to the code, see [Contributing](https://github.com/hackforla/tdm-calculator/wiki/Contributing-Code).
- To run the whole app locally in Docker containers (client, server and database), see [Running the app with Docker Compose](docs/docker.md).
- For internal server API docs, see [API Documentation](docs/api-documentation.md).

1. Access the [Issues tab](https://github.com/hackforla/tdm-calculator/issues), click "New Issue", and use the bug issue template to report it:

   - **Title**: Enter a concise, descriptive title for your issue.
   - **Comment**: Provide a detailed description of the issue, including what you expected to happen and what actually happened.

2. Preview and Submit the issue.

Then go to the [projects Kanban](https://github.com/orgs/hackforla/projects/68/views/1), where you will see your new issue appear under the 'New Issue Approval' column. After being discussed in the next team meeting, PMs will move the issue to the prioritized backlog or 'In Progress,' depending on its status. If it's dependent on other issues that are not resolved, it will be moved to the 'Icebox.'

## Contact Information

Please use the #tdm-calculator Slack channel to communicate with the whole project team.

If you have any questions or comments, feel free to reach out to:

- Hack For LA
- Email: tdm@hackforla.org

### Licensing

https://github.com/hackforla/tdm-calculator/blob/develop/LICENSE

_this readme file is sourced from [Jessica Sand](http://jessicasand.com/other-stuff/just-enough-docs/)_
