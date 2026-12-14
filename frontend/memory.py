import os
import requests

URL = "https://fiery-buffalo-775.ap-southeast-2.convex.site/memory"

def memory(action, **kwargs):
    response = requests.post(
        URL,
        headers={
            "Authorization": "Bearer " + os.environ["ROBIN_SECRET"],
            "Content-Type": "application/json"
        },
        json={"action": action, **kwargs},
        timeout=20
    )

    response.raise_for_status()
    return response.json()
