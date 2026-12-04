import React, { useContext, useState } from "react";
import CalculationsContext from "../../contexts/CalculationsContext";
import ConfigContext from "../../contexts/ConfigContext";
import { formatCalculation } from "../../helpers/Calculations";
import UniversalSelect from "../UI/UniversalSelect";
import RuleViewContainer from "./RuleViewContainer";

const Admin = () => {
  const calculations = useContext(CalculationsContext);
  const config = useContext(ConfigContext);
  const [selectedCalculationId, setSelectedCalculationId] = useState(null);

  const versions = Object.values(calculations ?? {})
    .filter(calculation => Number.isInteger(calculation?.id))
    .sort((a, b) => b.id - a.id);
  const selectedCalculation =
    calculations?.[selectedCalculationId ?? config?.CURRENT_CALCULATION_ID] ??
    versions[0];

  const versionOptions = versions.map(calculation => ({
    value: String(calculation.id),
    label: formatCalculation(calculation)
  }));
  const calculationRules =
    selectedCalculation?.rules?.filter(
      rule => rule.category === "calculation"
    ) ?? [];

  return (
    <div style={{ width: "90vw", padding: "1rem" }}>
      <h3>Program Guidelines Calculation</h3>
      <div style={{ maxWidth: "360px" }}>
        <label htmlFor="program-guidelines-version">
          Program Guidelines Version
        </label>
        <UniversalSelect
          id="program-guidelines-version"
          name="Program Guidelines Version"
          options={versionOptions}
          value={selectedCalculation ? String(selectedCalculation.id) : ""}
          onChange={event => setSelectedCalculationId(event.target.value)}
          disabled={versionOptions.length === 0}
        />
      </div>
      <div>
        <h4>Calculation Rule</h4>
        {calculationRules.length > 0 ? (
          <RuleViewContainer
            key={selectedCalculation.id}
            rules={calculationRules}
          />
        ) : (
          <div>No Rules Loaded</div>
        )}
      </div>
    </div>
  );
};

export default Admin;
