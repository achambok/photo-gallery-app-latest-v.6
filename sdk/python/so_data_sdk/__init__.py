"""
SO-DATA Platform Python SDK
Privacy-first sovereign storage platform
"""

import requests
import json
import base64
from typing import Optional, List, Dict, Any, BinaryIO
from dataclasses import dataclass
from cryptography.fernet import Fernet
import io

__version__ = "1.0.0"

@dataclass
class FileMetadata:
    id: str
    filename: str
    type: str
    size: int
    region: str
    uploaded_at: str
    tags: Optional[List[str]] = None
    thumbnail: Optional[str] = None
    encrypted: Optional[bool] = False

@dataclass
class StorageRegion:
    id: str
    name: str
    code: str
    flag: str
    description: str
    available: bool

class SODataSDK:
    """SO-DATA Platform Python SDK"""
    
    def __init__(self, api_url: str = "https://api.so-data.com/api/v1", 
                 auth_token: Optional[str] = None,
                 region: str = "us",
                 encryption: bool = False):
        self.api_url = api_url.rstrip('/')
        self.auth_token = auth_token
        self.region = region
        self.encryption = encryption
        self.session = requests.Session()
        
        if auth_token:
            self.session.headers.update({
                'Authorization': f'Bearer {auth_token}'
            })
    
    def set_auth_token(self, token: str) -> None:
        """Set authentication token"""
        self.auth_token = token
        self.session.headers.update({
            'Authorization': f'Bearer {token}'
        })
    
    def set_region(self, region: str) -> None:
        """Set default storage region"""
        self.region = region
    
    def _request(self, method: str, endpoint: str, **kwargs) -> Dict[Any, Any]:
        """Make HTTP request to API"""
        url = f"{self.api_url}{endpoint}"
        
        response = self.session.request(method, url, **kwargs)
        
        if not response.ok:
            try:
                error_data = response.json()
                raise Exception(error_data.get('error', f'HTTP {response.status_code}'))
            except json.JSONDecodeError:
                raise Exception(f'HTTP {response.status_code}')
        
        return response.json()
    
    def _encrypt_file(self, file_data: bytes) -> tuple[bytes, str]:
        """Encrypt file data using Fernet encryption"""
        key = Fernet.generate_key()
        fernet = Fernet(key)
        encrypted_data = fernet.encrypt(file_data)
        return encrypted_data, base64.b64encode(key).decode()
    
    def _decrypt_file(self, encrypted_data: bytes, key_str: str) -> bytes:
        """Decrypt file data"""
        key = base64.b64decode(key_str.encode())
        fernet = Fernet(key)
        return fernet.decrypt(encrypted_data)
    
    def upload_file(self, 
                   file_path: Optional[str] = None,
                   file_data: Optional[bytes] = None,
                   filename: Optional[str] = None,
                   content_type: Optional[str] = None,
                   region: Optional[str] = None,
                   tags: Optional[List[str]] = None,
                   encrypt: Optional[bool] = None) -> Dict[str, Any]:
        """
        Upload a file to SO-DATA Platform
        
        Args:
            file_path: Path to file to upload
            file_data: Raw file data (alternative to file_path)
            filename: Name of the file
            content_type: MIME type of the file
            region: Storage region (defaults to SDK region)
            tags: List of tags for the file
            encrypt: Whether to encrypt the file (defaults to SDK encryption setting)
            
        Returns:
            Dict containing file ID, download URL, and metadata
        """
        if file_path:
            with open(file_path, 'rb') as f:
                file_data = f.read()
            if not filename:
                filename = file_path.split('/')[-1]
        
        if not file_data or not filename:
            raise ValueError("Either file_path or both file_data and filename must be provided")
        
        upload_region = region or self.region
        should_encrypt = encrypt if encrypt is not None else self.encryption
        file_tags = tags or []
        
        # Encrypt file if requested
        encryption_data = None
        if should_encrypt:
            file_data, encryption_key = self._encrypt_file(file_data)
            encryption_data = {'key': encryption_key}
        
        # Prepare multipart form data
        files = {
            'file': (filename, io.BytesIO(file_data), content_type or 'application/octet-stream')
        }
        
        data = {
            'region': upload_region,
            'tags': json.dumps(file_tags)
        }
        
        if encryption_data:
            data['encryption'] = json.dumps(encryption_data)
        
        response = self.session.post(
            f"{self.api_url}/storage/upload",
            files=files,
            data=data
        )
        
        if not response.ok:
            try:
                error_data = response.json()
                raise Exception(error_data.get('error', f'Upload failed: HTTP {response.status_code}'))
            except json.JSONDecodeError:
                raise Exception(f'Upload failed: HTTP {response.status_code}')
        
        return response.json()['data']
    
    def list_files(self, region: Optional[str] = None) -> List[FileMetadata]:
        """List files in storage"""
        params = {}
        if region:
            params['region'] = region
        
        response = self._request('GET', '/storage/list', params=params)
        
        return [FileMetadata(**file_data) for file_data in response['data']]
    
    def delete_file(self, file_id: str, region: Optional[str] = None) -> None:
        """Delete a file"""
        data = {
            'fileId': file_id,
            'region': region or self.region
        }
        
        self._request('DELETE', '/storage/delete', json=data)
    
    def download_file(self, file_id: str, region: Optional[str] = None) -> bytes:
        """Download a file"""
        params = {
            'fileId': file_id,
            'region': region or self.region
        }
        
        response = self.session.get(
            f"{self.api_url}/storage/download",
            params=params
        )
        
        if not response.ok:
            raise Exception(f'Download failed: HTTP {response.status_code}')
        
        return response.content
    
    def get_regions(self) -> List[StorageRegion]:
        """Get available storage regions"""
        response = self._request('GET', '/sovereignty/regions')
        
        return [StorageRegion(**region_data) for region_data in response['data']]

# Convenience function for quick setup
def create_client(auth_token: str, 
                 api_url: str = "https://api.so-data.com/api/v1",
                 region: str = "us",
                 encryption: bool = False) -> SODataSDK:
    """Create a configured SO-DATA SDK client"""
    return SODataSDK(
        api_url=api_url,
        auth_token=auth_token,
        region=region,
        encryption=encryption
    )
