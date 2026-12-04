import { MoreMenu } from "@/components/app/more-menu";
import { Screen } from "@/components/app/screen";

export { RouteErrorBoundary as ErrorBoundary } from "@/components/app/route-error-boundary";

/**
 * The More tab opens `MoreMenuSheet` instead of this screen (see the tabs layout). The
 * route stays so a link to it still lands somewhere, showing the same menu full screen.
 */
export default function MoreScreen() {
  return (
    <Screen title="More">
      <MoreMenu onNavigate={(go) => go()} />
    </Screen>
  );
}
