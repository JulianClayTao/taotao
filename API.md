# API 接口文档

## 基础信息

- 基础路径:
  - 本地开发: `http://0.0.0.0:8000`
  - Docker 部署: `http://localhost:8001`（端口映射 8001→8000）
- 响应格式: JSON

---

## 错误码定义

### 通用错误码 (1xxx)

| 错误码 | 说明 | HTTP 状态码 |
|--------|------|-------------|
| 1001 | 参数无效 | 400 |
| 1002 | 文件不存在 | 404 |
| 1003 | 任务不存在 | 404 |
| 1004 | 任务类型不符合要求 | 400 |
| 1005 | 任务尚未完成（status 不是 success） | 400 |

### Repair 服务错误码 (2xxx)

2xxx 错误码都是 **异步** 返回

| 错误码 | 说明 | 返回时机 |
|--------|------|----------|
| 2001 | 网格没有纹理 | 异步（GET /tasks/{id} data.error.code） |
| 2002 | 网格处理失败 | 异步（GET /tasks/{id} data.error.code） |
| 2003 | GLB 导出失败 | 异步（GET /tasks/{id} data.error.code） |

### Quantize 服务错误码 (3xxx)

3xxx 错误码都是 **异步** 返回。

| 错误码 | 说明 | 返回时机 |
|--------|------|----------|
| 3001 | 网格没有纹理 | 异步（GET /tasks/{id} data.error.code） |
| 3002 | 参数无效 | 异步（GET /tasks/{id} data.error.code） |
| 3003 | 量化失败 | 异步（GET /tasks/{id} data.error.code） |
| 3004 | 格式化输出失败 | 异步（GET /tasks/{id} data.error.code） |

### Compress 服务错误码 (4xxx)

4xxx 错误码都是 **异步** 返回。

| 错误码 | 说明 | 返回时机 |
|--------|------|----------|
| 4001 | 贴图压缩失败 | 异步（GET /tasks/{id} data.error.code） |

---

## 响应格式

### 成功响应

```json
{
  "code": 0,
  "data": { ... }
}
```

### 错误响应

```json
{
  "code": <错误码>,
  "message": "<错误信息>",
  "data": null
}
```

### 任务查询响应

`GET /api/v3/tasks/{task_id}` 的 `code` 始终为 `0`（表示查询请求本身成功）。
任务自身的成败通过 `data.status` 和 `data.error` 表示，不影响外层 `code`。

---

## 端点

### POST /api/v3/upload

上传 GLB 文件，支持两种模式：

- **模式一：文件上传**（`multipart/form-data`）—— 同步完成，直接返回 `status: success`
- **模式二：URL 下载**（`application/json`）—— 异步后台下载，返回 `status: pending`，需轮询 `/tasks/{id}` 确认

#### 模式一：文件上传

**请求** `multipart/form-data`

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| `file` | 文件 | 是 | 扩展名必须为 `.glb` |

**响应 200**：
```json
{
  "code": 0,
  "data": {
    "task_id": "uuid-xxx",
    "status": "success"
  }
}
```

#### 模式二：URL 下载

**请求** `application/json`

| 字段 | 类型 | 必填 | 校验 |
|------|------|------|------|
| `model_url` | string | 是 | 非空字符串 |

**响应 202**：
```json
{
  "code": 0,
  "data": {
    "task_id": "uuid-xxx",
    "status": "pending"
  }
}
```

**错误响应**：

| 场景 | code | HTTP |
|------|------|------|
| 未提供文件 / `model_url` 为空 | 1001 | 400 |
| 文件扩展名不是 `.glb` | 1001 | 400 |

---

### POST /api/v3/repair

提交修复任务。输入文件取自上游 upload 任务的输出文件。

**请求** `application/json`

| 字段 | 类型 | 必填 | 校验规则 |
|------|------|------|----------|
| `input_task_id` | string | 是 | 非空；任务存在；`task_type == upload`；`status == success` |

**响应 202**：
```json
{
  "code": 0,
  "data": {
    "task_id": "uuid-yyy",
    "status": "pending",
    "input_task_id": "uuid-xxx"
  }
}
```

**错误响应**：

| 场景 | code | HTTP |
|------|------|------|
| `input_task_id` 为空 | 1001 | 400 |
| 任务不存在 | 1003 | 404 |
| 任务类型不是 upload | 1004 | 400 |
| 任务状态不是 success | 1005 | 400 |

---

### POST /api/v3/quantize

**默认模式**：自动多方案量化，输出 FCOL 文件。输入文件取自上游 upload 或 repair 任务的输出文件。

**请求** `application/json`

| 字段 | 类型 | 必填 | 默认值 | 校验规则 |
|------|------|------|--------|----------|
| `input_task_id` | string | 是 | — | 任务存在；`task_type` 为 `upload` 或 `repair`；`status == success` |

**响应 202**：
```json
{
  "code": 0,
  "data": {
    "task_id": "uuid-zzz",
    "status": "pending",
    "input_task_id": "uuid-xxx"
  }
}
```

**错误响应**：

| 场景 | code | HTTP |
|------|------|------|
| `input_task_id` 为空 | 1001 | 400 |
| 任务不存在 | 1003 | 404 |
| 任务类型不是 upload 或 repair | 1004 | 400 |
| 任务状态不是 success | 1005 | 400 |

---

### POST /api/v3/quantize/debug

**手动模式**：指定量化参数，用于调试对比特定方法+数量+格式。

**请求** `application/json`

| 字段 | 类型 | 必填 | 默认值 | 校验规则 |
|------|------|------|--------|----------|
| `input_task_id` | string | 是 | — | 任务存在；`task_type` 为 `upload` 或 `repair`；`status == success` |
| `color_count` | int | 否 | `8` | `2 ≤ x ≤ 16` |
| `color_space` | string | 否 | `"rgb"` | 枚举：`rgb` \| `hsv` \| `lab` \| `ycbcr` |
| `method` | string | 否 | `"new_yy_method"` | 枚举：`kmeans` \| `kmeans_auto` \| `bisecting_kmeans` \| `mean_shift` \| `labelling` \| `new_yy_method` |
| `output_format` | string | 否 | `"glb"` | 枚举：`glb` \| `obj` \| `fcol` |

**响应 202**：
```json
{
  "code": 0,
  "data": {
    "task_id": "uuid-zzz",
    "status": "pending",
    "input_task_id": "uuid-xxx"
  }
}
```

**错误响应**：

| 场景 | code | HTTP |
|------|------|------|
| `input_task_id` 为空 | 1001 | 400 |
| 任务不存在 | 1003 | 404 |
| 任务类型不是 upload 或 repair | 1004 | 400 |
| 任务状态不是 success | 1005 | 400 |
| 参数不合法（枚举、范围） | 1001 | 400 |

---

### POST /api/v3/compress

对 GLB 贴图做有损重新编码以减小体积。输入文件取自上游 upload 或 repair 任务的输出文件。

**请求** `application/json`

| 字段 | 类型 | 必填 | 校验规则 |
|------|------|------|----------|
| `input_task_id` | string | 是 | 任务存在；`task_type` 为 `upload` 或 `repair`；`status == success` |

**响应 202**：
```json
{
  "code": 0,
  "data": {
    "task_id": "uuid-www",
    "status": "pending",
    "input_task_id": "uuid-xxx"
  }
}
```

**错误响应**：

| 场景 | code | HTTP |
|------|------|------|
| `input_task_id` 为空 | 1001 | 400 |
| 任务不存在 | 1003 | 404 |
| 任务类型不是 upload 或 repair | 1004 | 400 |
| 任务状态不是 success | 1005 | 400 |

---

### GET /api/v3/tasks/{task_id}

查询任务状态与结果。**所有任务类型、所有状态均使用此一个端点。**

`code` 始终为 `0`（查询请求本身成功）；任务自身的成败通过 `data.status` 和 `data.error` 表示。

**响应 200** — `data` 字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `task_id` | string | 任务 UUID |
| `task_type` | string | `upload` / `repair` / `quantize` / `compress` |
| `status` | string | `pending` / `running` / `success` / `failed` |
| `input_task_id` | string \| null | 上游任务 ID。upload 任务固定为 null |
| `created_at` | string (ISO8601) | 任务创建时间 |
| `started_at` | string (ISO8601) \| null | 处理开始时间；pending 时为 null |
| `completed_at` | string (ISO8601) \| null | 完成时间；pending / running 时为 null |
| `error` | object \| null | 失败信息，结构 `{code: int, message: string}`；仅 failed 时有 |
| `output` | object \| null | 输出文件信息；仅 success 时有，但 upload 任务 success 时也固定为 null（上传文件不提供下载） |

**`output` 子字段**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `download_url` | string | 绝对 URL，下载处理后的文件 |
| `format` | string | 文件格式：`glb` / `obj` / `fcol` |
| `mtl_url` | string | OBJ 配套 MTL 文件 URL；仅 `quantize` + `format=obj` 时有 |

**示例 — upload success**：
```json
{
  "code": 0,
  "data": {
    "task_id": "aaa",
    "task_type": "upload",
    "status": "success",
    "input_task_id": null,
    "created_at": "2026-05-13T10:00:00Z",
    "started_at": null,
    "completed_at": "2026-05-13T10:00:00Z",
    "error": null,
    "output": null
  }
}
```

**示例 — repair success**：
```json
{
  "code": 0,
  "data": {
    "task_id": "yyy",
    "task_type": "repair",
    "status": "success",
    "input_task_id": "xxx",
    "created_at": "2026-05-13T10:00:30Z",
    "started_at": "2026-05-13T10:00:31Z",
    "completed_at": "2026-05-13T10:00:45Z",
    "error": null,
    "output": {
      "download_url": "/api/v3/download/yyy_repaired.glb",
      "format": "glb"
    }
  }
}
```

**示例 — quantize success (手动模式, glb)**：
```json
{
  "code": 0,
  "data": {
    "task_id": "zzz",
    "task_type": "quantize",
    "status": "success",
    "input_task_id": "xxx",
    "created_at": "2026-05-13T10:01:00Z",
    "started_at": "2026-05-13T10:01:01Z",
    "completed_at": "2026-05-13T10:01:30Z",
    "error": null,
    "output": {
      "download_url": "/api/v3/download/zzz_quantized.glb",
      "format": "glb"
    }
  }
}
```

**示例 — quantize success (默认模式, fcol)**：
```json
{
  "code": 0,
  "data": {
    "task_id": "qqq",
    "task_type": "quantize",
    "status": "success",
    "input_task_id": "xxx",
    "created_at": "2026-05-13T10:01:00Z",
    "started_at": "2026-05-13T10:01:01Z",
    "completed_at": "2026-05-13T10:01:30Z",
    "error": null,
    "output": {
      "download_url": "/api/v3/download/qqq_quantized.fcol",
      "format": "fcol"
    }
  }
}
```

**示例 — quantize success (obj, 含 mtl_url)**：
```json
{
  "code": 0,
  "data": {
    "task_id": "mmm",
    "task_type": "quantize",
    "status": "success",
    "input_task_id": "xxx",
    "created_at": "2026-05-13T10:01:00Z",
    "started_at": "2026-05-13T10:01:01Z",
    "completed_at": "2026-05-13T10:01:30Z",
    "error": null,
    "output": {
      "download_url": "/api/v3/download/mmm_quantized.obj",
      "format": "obj",
      "mtl_url": "/api/v3/download/mmm_quantized.mtl"
    }
  }
}
```

**示例 — compress success**：
```json
{
  "code": 0,
  "data": {
    "task_id": "www",
    "task_type": "compress",
    "status": "success",
    "input_task_id": "xxx",
    "created_at": "2026-05-13T10:02:00Z",
    "started_at": "2026-05-13T10:02:01Z",
    "completed_at": "2026-05-13T10:02:03Z",
    "error": null,
    "output": {
      "download_url": "/api/v3/download/www_compressed.glb",
      "format": "glb"
    }
  }
}
```

**示例 — repair failed**：
```json
{
  "code": 0,
  "data": {
    "task_id": "yyy",
    "task_type": "repair",
    "status": "failed",
    "input_task_id": "xxx",
    "created_at": "2026-05-13T10:00:30Z",
    "started_at": "2026-05-13T10:00:31Z",
    "completed_at": "2026-05-13T10:00:45Z",
    "error": {"code": 2002, "message": "Mesh processing failed: ..."},
    "output": null
  }
}
```

**示例 — compress failed (4xxx 错误码)**：
```json
{
  "code": 0,
  "data": {
    "task_id": "www",
    "task_type": "compress",
    "status": "failed",
    "input_task_id": "xxx",
    "created_at": "2026-05-13T10:02:00Z",
    "started_at": "2026-05-13T10:02:01Z",
    "completed_at": "2026-05-13T10:02:02Z",
    "error": {"code": 4001, "message": "Compress failed: ..."},
    "output": null
  }
}
```

**错误响应 404**（task_id 不存在）：
```json
{
  "code": 1003,
  "message": "Task not found",
  "data": null
}
```

---

### GET /api/v3/download/{filename}

下载处理后的文件（仅 repair / quantize 任务的输出文件）。

**响应**：文件流

**错误响应 404**：
```json
{
  "code": 1002,
  "message": "File not found",
  "data": null
}
```

---

## 任务链约束

| 操作 | `input_task_id` 允许的 `task_type` | `input_task_id` 要求的 `status` |
|------|------------------------------------|---------------------------------|
| repair | `upload` 或 `compress` | `success` |
| quantize | `upload` 或 `repair` 或 `compress` | `success` |
| compress | `upload` 或 `repair` | `success` |

---

## 完整工作流示例

```python
import requests, time

BASE = "http://localhost:8000"

# 1. 上传文件
with open("model.glb", "rb") as f:
    r = requests.post(f"{BASE}/api/v3/upload", files={"file": ("model.glb", f)})
upload_task_id = r.json()["data"]["task_id"]

# 2. (可选) 修复
r = requests.post(f"{BASE}/api/v3/repair",
                  json={"input_task_id": upload_task_id})
repair_task_id = r.json()["data"]["task_id"]

# 轮询修复完成
while True:
    r = requests.get(f"{BASE}/api/v3/tasks/{repair_task_id}")
    if r.json()["data"]["status"] in ("success", "failed"):
        break
    time.sleep(2)

# 3. 量化（默认模式，自动多方案输出 FCOL）
r = requests.post(f"{BASE}/api/v3/quantize", json={
    "input_task_id": repair_task_id
})
quantize_task_id = r.json()["data"]["task_id"]

# 3b. 量化（手动模式，指定参数）
r = requests.post(f"{BASE}/api/v3/quantize/debug", json={
    "input_task_id": repair_task_id,
    "color_count": 8,
    "output_format": "glb"
})

# 4. (可选) 贴图压缩
r = requests.post(f"{BASE}/api/v3/compress", json={
    "input_task_id": upload_task_id,   # 可指向 upload 或 repair 任务
})
compress_task_id = r.json()["data"]["task_id"]

while True:
    r = requests.get(f"{BASE}/api/v3/tasks/{compress_task_id}")
    data = r.json()["data"]
    if data["status"] == "success":
        print("压缩后:", BASE + data["output"]["download_url"])
        break
    if data["status"] == "failed":
        print("失败:", data["error"])
        break
    time.sleep(2)

# 轮询量化完成
while True:
    r = requests.get(f"{BASE}/api/v3/tasks/{quantize_task_id}")
    data = r.json()["data"]
    if data["status"] == "success":
        print("下载地址:", BASE + data["output"]["download_url"])
        break
    if data["status"] == "failed":
        print("失败:", data["error"])
        break
    time.sleep(2)
```
