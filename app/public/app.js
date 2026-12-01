import { SkillSwapController } from './SkillSwapController.js';
import { SkillSwapView } from './SkillSwapView.js';
import { DashboardSessions } from './dashboard-sessions.js';

const view = new SkillSwapView();

// ConcreteObservers: each object updates one independent view of the dashboard.
const sessionListObserver = { update: snapshot => view.renderSessionList(snapshot) };
const sessionSummaryObserver = { update: snapshot => view.renderSessionSummary(snapshot) };

// Client wiring: the Subject only needs each observer's update(snapshot) contract.
const sessionViews = new DashboardSessions();
sessionViews.subscribe(sessionListObserver);
sessionViews.subscribe(sessionSummaryObserver);

const controller = new SkillSwapController(view, sessionViews);
await controller.start();
