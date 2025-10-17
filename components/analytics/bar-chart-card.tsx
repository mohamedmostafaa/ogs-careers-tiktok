"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

interface BarChartCardProps {
  title: string
  description: string
  data: any[]
  dataKey: string
  xAxisKey: string
  height?: string
  layout?: "horizontal" | "vertical"
  xAxisAngle?: number
  yAxisWidth?: number
}

export function BarChartCard({
  title,
  description,
  data,
  dataKey,
  xAxisKey,
  height = "h-[300px]",
  layout = "horizontal",
  xAxisAngle = 0,
  yAxisWidth,
}: BarChartCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            [dataKey]: {
              label: dataKey,
              color: "hsl(var(--chart-1))",
            },
          }}
          className={height}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout={layout}>
              <CartesianGrid strokeDasharray="3 3" />
              {layout === "horizontal" ? (
                <>
                  <XAxis
                    dataKey={xAxisKey}
                    angle={xAxisAngle}
                    textAnchor={xAxisAngle !== 0 ? "end" : "middle"}
                    height={xAxisAngle !== 0 ? 100 : undefined}
                  />
                  <YAxis />
                </>
              ) : (
                <>
                  <XAxis type="number" />
                  <YAxis dataKey={xAxisKey} type="category" width={yAxisWidth} />
                </>
              )}
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey={dataKey} fill={`var(--color-${dataKey})`} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
