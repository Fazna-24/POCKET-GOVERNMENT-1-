import React, { useState, useEffect } from "react";
import PublicApp from "./public-app/PublicApp";
import CrmApp from "./crm-app/CrmApp";

export default function App() {
  const [isCrm, setIsCrm] = useState(false);

  useEffect(() => {
    // Determine which separate React application to route to based on URL pathname
    const checkPath = () => {
      const path = window.location.pathname;
      setIsCrm(path.startsWith("/crm"));
    };

    checkPath();
    
    // Listen to history popstate/navigation events
    window.addEventListener("popstate", checkPath);
    return () => {
      window.removeEventListener("popstate", checkPath);
    };
  }, []);

  // Return completely isolated applications as requested
  if (isCrm) {
    return <CrmApp />;
  }

  return <PublicApp />;
}
