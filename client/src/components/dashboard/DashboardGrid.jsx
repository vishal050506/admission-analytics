import { Responsive, WidthProvider } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import WidgetRunner from './WidgetRunner';

const ResponsiveGridLayout = WidthProvider(Responsive);

export default function DashboardGrid({
  charts = [],
  globalFilters = {},
  canEdit = false,
  onLayoutCommit,
  onEditWidget,
  onDeleteWidget,
  onItemClick,
}) {
  const lgLayout = charts.map((c, idx) => {
    const isKpi = c.chartType === 'kpi';
    const rawH = c.layout?.h ?? (isKpi ? 3 : 4);
    return {
      i: c.widgetId,
      x: c.layout?.x ?? (idx % 2) * 6,
      y: c.layout?.y ?? Math.floor(idx / 2) * 4,
      w: c.layout?.w ?? (isKpi ? 4 : 6),
      h: Math.max(rawH, 3),
      minW: 3,
      minH: 3,
    };
  });

  const handleLayoutStop = (layout) => {
    if (!canEdit || !onLayoutCommit) return;
    const byId = new Map(layout.map((item) => [item.i, item]));
    const updatedCharts = charts.map((c) => {
      const l = byId.get(c.widgetId);
      if (!l) return c;
      return {
        ...c,
        layout: {
          x: l.x,
          y: l.y,
          w: l.w,
          h: l.h,
        },
      };
    });
    onLayoutCommit(updatedCharts);
  };

  return (
    <ResponsiveGridLayout
      className="layout -mx-2"
      layouts={{ lg: lgLayout }}
      breakpoints={{ lg: 1024, md: 768, sm: 640, xs: 0 }}
      cols={{ lg: 12, md: 12, sm: 6, xs: 4 }}
      rowHeight={85}
      margin={[16, 16]}
      isDraggable={canEdit}
      isResizable={canEdit}
      draggableHandle=".widget-drag-handle"
      onDragStop={handleLayoutStop}
      onResizeStop={handleLayoutStop}
    >
      {charts.map((widget) => (
        <div key={widget.widgetId}>
          <WidgetRunner
            widget={widget}
            globalFilters={globalFilters}
            canEdit={canEdit}
            onEdit={onEditWidget}
            onDelete={onDeleteWidget}
            onItemClick={onItemClick}
          />
        </div>
      ))}
    </ResponsiveGridLayout>
  );
}
