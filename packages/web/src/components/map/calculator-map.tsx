"use client";

import { Component, type ComponentProps } from "react";
import { Card } from "../ui/card";
import { HighwayMap } from "./highway-map";
import { ZoneLegend } from "./zone-legend";

type CalculatorMapProps = Omit<ComponentProps<typeof HighwayMap>, "onUnavailable">;

export class CalculatorMap extends Component<CalculatorMapProps> {
  state = { unavailable: false };

  static getDerivedStateFromError() {
    return { unavailable: true };
  }

  private showUnavailable = () => {
    this.setState({ unavailable: true });
  };

  render() {
    if (this.state.unavailable) {
      return (
        <Card className="px-4 py-3 text-sm text-slate-700">
          <p role="status">Map unavailable. Use the entry and exit fields below.</p>
        </Card>
      );
    }

    return (
      <Card>
        <div className="p-1">
          <HighwayMap {...this.props} onUnavailable={this.showUnavailable} />
        </div>
        <div className="px-5 py-3">
          <ZoneLegend />
        </div>
      </Card>
    );
  }
}
