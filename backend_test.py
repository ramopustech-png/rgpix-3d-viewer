import requests
import sys
import io
from datetime import datetime

class RGpix3DViewerAPITester:
    def __init__(self, base_url="https://rgpix-viewer.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.uploaded_model_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'} if not files else {}
        if headers:
            default_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=30)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    if 'Content-Type' in default_headers:
                        del default_headers['Content-Type']
                    response = requests.post(url, files=files, headers=default_headers, timeout=60)
                else:
                    response = requests.post(url, json=data, headers=default_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json() if response.content else {}
                    if response_data:
                        print(f"   Response: {response_data}")
                except:
                    print(f"   Response: Binary data ({len(response.content)} bytes)")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json() if response.content else {}
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")

            return success, response

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, None

    def test_root_endpoint(self):
        """Test GET /api/ returns correct message"""
        success, response = self.run_test(
            "Root API endpoint",
            "GET",
            "api/",
            200
        )
        if success and response:
            try:
                data = response.json()
                if data.get('message') == 'RGpix-3D-Viewer API':
                    print("   ✅ Correct API message returned")
                    return True
                else:
                    print(f"   ❌ Unexpected message: {data.get('message')}")
                    return False
            except:
                print("   ❌ Invalid JSON response")
                return False
        return False

    def test_upload_model(self):
        """Test POST /api/models/upload - upload a 3D model file"""
        # Create a simple GLB file content (minimal valid GLB)
        glb_content = self.create_minimal_glb()
        
        files = {'file': ('test_model.glb', io.BytesIO(glb_content), 'model/gltf-binary')}
        
        success, response = self.run_test(
            "Upload 3D model",
            "POST",
            "api/models/upload",
            200,  # Expecting 200, but backend returns 200 for successful upload
            files=files
        )
        
        if success and response:
            try:
                data = response.json()
                if 'id' in data and 'name' in data and 'format' in data:
                    self.uploaded_model_id = data['id']
                    print(f"   ✅ Model uploaded with ID: {self.uploaded_model_id}")
                    return True
                else:
                    print(f"   ❌ Missing required fields in response: {data}")
                    return False
            except:
                print("   ❌ Invalid JSON response")
                return False
        return False

    def test_list_models(self):
        """Test GET /api/models - list models returns uploaded model"""
        success, response = self.run_test(
            "List models",
            "GET",
            "api/models",
            200
        )
        
        if success and response:
            try:
                data = response.json()
                if isinstance(data, list):
                    print(f"   ✅ Found {len(data)} models")
                    if self.uploaded_model_id:
                        # Check if our uploaded model is in the list
                        found_model = any(model.get('id') == self.uploaded_model_id for model in data)
                        if found_model:
                            print(f"   ✅ Uploaded model found in list")
                        else:
                            print(f"   ❌ Uploaded model not found in list")
                            return False
                    return True
                else:
                    print(f"   ❌ Expected list, got: {type(data)}")
                    return False
            except:
                print("   ❌ Invalid JSON response")
                return False
        return False

    def test_download_model_file(self):
        """Test GET /api/models/{id}/file - download model file returns binary"""
        if not self.uploaded_model_id:
            print("   ⚠️  Skipping - No uploaded model ID available")
            return False
            
        success, response = self.run_test(
            "Download model file",
            "GET",
            f"api/models/{self.uploaded_model_id}/file",
            200
        )
        
        if success and response:
            if response.content and len(response.content) > 0:
                print(f"   ✅ Binary file downloaded ({len(response.content)} bytes)")
                # Check content type
                content_type = response.headers.get('Content-Type', '')
                print(f"   Content-Type: {content_type}")
                return True
            else:
                print("   ❌ Empty response content")
                return False
        return False

    def test_delete_model(self):
        """Test DELETE /api/models/{id} - soft delete model"""
        if not self.uploaded_model_id:
            print("   ⚠️  Skipping - No uploaded model ID available")
            return False
            
        success, response = self.run_test(
            "Delete model",
            "DELETE",
            f"api/models/{self.uploaded_model_id}",
            200
        )
        
        if success and response:
            try:
                data = response.json()
                if data.get('message') == 'Model deleted':
                    print("   ✅ Model deleted successfully")
                    return True
                else:
                    print(f"   ❌ Unexpected delete message: {data.get('message')}")
                    return False
            except:
                print("   ❌ Invalid JSON response")
                return False
        return False

    def create_minimal_glb(self):
        """Create a minimal valid GLB file for testing"""
        # This is a minimal GLB file with just the required headers
        # GLB format: 12-byte header + JSON chunk + optional BIN chunk
        
        # JSON content (minimal glTF)
        json_content = {
            "asset": {"version": "2.0"},
            "scenes": [{"nodes": [0]}],
            "nodes": [{"mesh": 0}],
            "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
            "accessors": [{"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}],
            "bufferViews": [{"buffer": 0, "byteLength": 36}],
            "buffers": [{"byteLength": 36}]
        }
        
        import json
        json_str = json.dumps(json_content, separators=(',', ':'))
        json_bytes = json_str.encode('utf-8')
        
        # Pad JSON to 4-byte boundary
        json_padding = (4 - (len(json_bytes) % 4)) % 4
        json_bytes += b' ' * json_padding
        
        # Binary data (3 vertices for a triangle)
        bin_data = b'\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00' + \
                   b'\x00\x00\x80\x3f\x00\x00\x00\x00\x00\x00\x00\x00' + \
                   b'\x00\x00\x00\x00\x00\x00\x80\x3f\x00\x00\x00\x00'
        
        # GLB header
        magic = b'glTF'
        version = (2).to_bytes(4, 'little')
        total_length = (12 + 8 + len(json_bytes) + 8 + len(bin_data)).to_bytes(4, 'little')
        
        # JSON chunk header
        json_chunk_length = len(json_bytes).to_bytes(4, 'little')
        json_chunk_type = b'JSON'
        
        # BIN chunk header
        bin_chunk_length = len(bin_data).to_bytes(4, 'little')
        bin_chunk_type = b'BIN\x00'
        
        # Combine all parts
        glb_content = (magic + version + total_length + 
                      json_chunk_length + json_chunk_type + json_bytes +
                      bin_chunk_length + bin_chunk_type + bin_data)
        
        return glb_content

def main():
    print("🚀 Starting RGpix-3D-Viewer API Tests")
    print("=" * 50)
    
    tester = RGpix3DViewerAPITester()
    
    # Run all tests in sequence
    tests = [
        tester.test_root_endpoint,
        tester.test_upload_model,
        tester.test_list_models,
        tester.test_download_model_file,
        tester.test_delete_model,
    ]
    
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
            tester.tests_run += 1
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("❌ Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())