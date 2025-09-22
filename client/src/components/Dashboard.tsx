import React from 'react';
import {
  Page,
  Layout,
  Card,
  Text,
  Badge,
  Button,
  DataTable,
  Banner,
  Divider,
  Box,
  Grid,
  BlockStack,
  InlineStack
} from '@shopify/polaris';

const Dashboard: React.FC = () => {
  const revenueData = [
    ['Today', '$1,247.32', '+8.2%'],
    ['Yesterday', '$1,154.89', '+5.7%'],
    ['This Week', '$8,439.21', '+12.4%'],
    ['This Month', '$34,892.76', '+15.8%'],
  ];

  const topProductsData = [
    ['Premium Headphones', '$129.99', '$124.99', '18', '+$89.82'],
    ['Wireless Mouse', '$52.99', '$49.99', '12', '+$36.00'],
    ['USB-C Cable', '$19.99', '$17.99', '8', '+$16.00'],
    ['Phone Case', '$24.99', '$22.99', '5', '+$10.00'],
  ];

  return (
    <Page
      title="PriceFlow AI Dashboard"
      primaryAction={{
        content: 'Run Optimization',
        onAction: () => console.log('Run optimization clicked')
      }}
    >
      <Layout>
        <Layout.Section>
          <Banner
            title="AI Optimization Active"
            status="success"
            action={{content: 'View Settings', onAction: () => {}}}
          >
            <p>Your pricing is being optimized automatically. 127 products updated in the last 24 hours.</p>
          </Banner>
        </Layout.Section>

        <Layout.Section>
          <Grid>
            <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 3, xl: 3}}>
              <Card>
                <Box padding="400">
                  <BlockStack gap="200">
                    <Text variant="headingMd" as="h3">
                      Revenue Impact
                    </Text>
                    <Text variant="heading2xl" as="p" tone="success">
                      +15.8%
                    </Text>
                    <Text variant="bodyMd" tone="subdued">
                      vs last month
                    </Text>
                  </BlockStack>
                </Box>
              </Card>
            </Grid.Cell>

            <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 3, xl: 3}}>
              <Card>
                <Box padding="400">
                  <BlockStack gap="200">
                    <Text variant="headingMd" as="h3">
                      Avg Order Value
                    </Text>
                    <Text variant="heading2xl" as="p">
                      $67.45
                    </Text>
                    <Text variant="bodyMd" tone="success">
                      +8.3% this week
                    </Text>
                  </BlockStack>
                </Box>
              </Card>
            </Grid.Cell>

            <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 3, xl: 3}}>
              <Card>
                <Box padding="400">
                  <BlockStack gap="200">
                    <Text variant="headingMd" as="h3">
                      Price Optimizations
                    </Text>
                    <Text variant="heading2xl" as="p">
                      127
                    </Text>
                    <Text variant="bodyMd" tone="subdued">
                      in last 24 hours
                    </Text>
                  </BlockStack>
                </Box>
              </Card>
            </Grid.Cell>

            <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 3, xl: 3}}>
              <Card>
                <Box padding="400">
                  <BlockStack gap="200">
                    <Text variant="headingMd" as="h3">
                      Conversion Rate
                    </Text>
                    <Text variant="heading2xl" as="p">
                      3.42%
                    </Text>
                    <Text variant="bodyMd" tone="critical">
                      -0.2% this week
                    </Text>
                  </BlockStack>
                </Box>
              </Card>
            </Grid.Cell>
          </Grid>
        </Layout.Section>

        <Layout.Section>
          <Grid>
            <Grid.Cell columnSpan={{xs: 6, sm: 6, md: 6, lg: 8, xl: 8}}>
              <Card>
                <Box padding="400">
                  <BlockStack gap="400">
                    <InlineStack align="space-between">
                      <Text variant="headingMd" as="h3">
                        Revenue Performance
                      </Text>
                      <Badge tone="success">Live</Badge>
                    </InlineStack>

                    <DataTable
                      columnContentTypes={['text', 'numeric', 'text']}
                      headings={['Period', 'Revenue', 'Change']}
                      rows={revenueData}
                    />

                    <Divider />

                    <InlineStack gap="200">
                      <Button variant="primary">View Full Analytics</Button>
                      <Button>Export Data</Button>
                    </InlineStack>
                  </BlockStack>
                </Box>
              </Card>
            </Grid.Cell>

            <Grid.Cell columnSpan={{xs: 6, sm: 6, md: 6, lg: 4, xl: 4}}>
              <Card>
                <Box padding="400">
                  <BlockStack gap="400">
                    <Text variant="headingMd" as="h3">
                      AI Insights
                    </Text>

                    <BlockStack gap="300">
                      <Box padding="300" background="bg-surface-success">
                        <BlockStack gap="200">
                          <Badge tone="success">Opportunity</Badge>
                          <Text variant="bodyMd">
                            23 products can increase prices by 10-15%
                          </Text>
                          <Text variant="bodySm" tone="subdued">
                            Est. +$3,200/month revenue
                          </Text>
                        </BlockStack>
                      </Box>

                      <Box padding="300" background="bg-surface-caution">
                        <BlockStack gap="200">
                          <Badge tone="caution">Warning</Badge>
                          <Text variant="bodyMd">
                            5 products priced above market average
                          </Text>
                          <Text variant="bodySm" tone="subdued">
                            May impact conversion rates
                          </Text>
                        </BlockStack>
                      </Box>
                    </BlockStack>

                    <Button fullWidth>View All Recommendations</Button>
                  </BlockStack>
                </Box>
              </Card>
            </Grid.Cell>
          </Grid>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <Box padding="400">
              <BlockStack gap="400">
                <InlineStack align="space-between">
                  <Text variant="headingMd" as="h3">
                    Top Performing Price Changes
                  </Text>
                  <Button>Manage Products</Button>
                </InlineStack>

                <DataTable
                  columnContentTypes={['text', 'numeric', 'numeric', 'numeric', 'numeric']}
                  headings={['Product', 'Current Price', 'Previous Price', 'Orders Today', 'Revenue Impact']}
                  rows={topProductsData}
                />
              </BlockStack>
            </Box>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
};

export default Dashboard;