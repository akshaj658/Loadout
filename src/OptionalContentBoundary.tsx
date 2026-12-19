import { Component, type ReactNode } from 'react';
// Optional renderer/chunk failures must never remove the surrounding portfolio.
export default class OptionalContentBoundary extends Component<{children: ReactNode; fallback: ReactNode}, {failed: boolean}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
