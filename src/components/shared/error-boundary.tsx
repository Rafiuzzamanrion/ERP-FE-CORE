"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

import { ErrorState } from "./error-state";

interface Props {
  children: ReactNode;
}

/** For one part of a page. Whole pages use error.tsx. */
export class ErrorBoundary extends Component<Props, { hasError: boolean }> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override render() {
    return this.state.hasError ? (
      <ErrorState onRetry={() => this.setState({ hasError: false })} />
    ) : (
      this.props.children
    );
  }
}
