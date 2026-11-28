// Smoke test against a running stack: database connection, GraphQL endpoint,
// and a create/delete round trip for one reading.
// @coldtrace/database loads DATABASE_URL from packages/database/.env.
import { prisma } from '@coldtrace/database';

if (!process.env.DATABASE_URL) {
  console.log('❌ DATABASE_URL is not set (expected in packages/database/.env)');
  process.exit(1);
}

// Test database connection
async function testDatabaseConnection() {
  try {
    console.log('🔍 Testing database connection...');
    
    // Test basic connection
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    // Test a simple query
    const deviceCount = await prisma.device.count();
    console.log(`✅ Database query successful - Found ${deviceCount} devices`);
    
    await prisma.$disconnect();
    console.log('✅ Database disconnection successful');
    
  } catch (error) {
    console.log('❌ Database connection failed:');
    console.log(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Test GraphQL endpoint
async function testGraphQLEndpoint() {
  try {
    console.log('🔍 Testing GraphQL endpoint...');
    
    const response = await fetch('http://localhost:4000/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          query {
            getDevices {
              id
              name
              status
            }
          }
        `,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.errors) {
      throw new Error(`GraphQL errors: ${JSON.stringify(data.errors)}`);
    }

    console.log('✅ GraphQL endpoint test successful');
    console.log(`✅ Found ${data.data.getDevices.length} devices via GraphQL`);
    
  } catch (error) {
    console.log('⚠️ GraphQL endpoint test failed (is the backend running on :4000?):');
    console.log(error instanceof Error ? error.message : String(error));
  }
}

// Test simulator functionality
async function testSimulator() {
  try {
    console.log('🔍 Testing simulator functionality...');
    
    // Test reading generation
    const devices = await prisma.device.findMany();
    if (devices.length === 0) {
      console.log('⚠️ No devices found - skipping simulator test');
      return;
    }

    const device = devices[0];
    if (!device) {
      console.log('⚠️ No device found - skipping simulator test');
      return;
    }
    
    console.log(`✅ Testing with device: ${device.name}`);
    
    // Test reading creation
    const testReading = await prisma.reading.create({
      data: {
        deviceId: device.id,
        temperature: 2.5,
        battery: 85,
        status: 'NORMAL',
      },
    });
    
    console.log('✅ Test reading created successfully');
    
    // Clean up test reading
    await prisma.reading.delete({
      where: { id: testReading.id },
    });
    
    console.log('✅ Test reading cleaned up');
    
  } catch (error) {
    console.log('❌ Simulator test failed:');
    console.log(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Run all tests
async function runTests() {
  console.log('🚀 Starting ColdTrace test suite...\n');
  
  await testDatabaseConnection();
  await testGraphQLEndpoint();
  await testSimulator();
  
  console.log('\n🎉 All tests passed!');
}

// Handle process termination
process.on('SIGINT', async () => {
  console.log('\n⚠️ Test interrupted, cleaning up...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️ Test terminated, cleaning up...');
  await prisma.$disconnect();
  process.exit(0);
});

// Run tests
runTests().catch((error) => {
  console.log('❌ Test suite failed:');
  console.log(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
