import { NavLink } from "react-router-dom";
import { primaryNavigationCommands } from "../domain/productRegistry";

function MainNavigation() {
  return (
    <nav className="main-navigation" aria-label="Primary">
      <ul className="nav-items">
        {primaryNavigationCommands().map((command) => {
          const label = command.label.replace(/^Go to /, "");
          if (command.status === "DISABLED" || command.status === "BLOCKED" || command.action?.kind !== "navigate") {
            return <li className="nav-item" key={command.id}><span className="nav-link disabled" aria-disabled="true" title={`${label} is unavailable in this build`}>{label}</span></li>;
          }
          return <li className="nav-item" key={command.id}><NavLink to={command.action.to} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>{label}</NavLink></li>;
        })}
      </ul>
    </nav>
  );
}

export default MainNavigation;
