# SKATEATLAS · 滑板世界图鉴

以滑板影片与教学为主题的中文站点。首页是可交互的世界地图，城市标点显示该地收录的影片数量；点击后地图飞入标志性滑板据点，并打开右侧影片列表。

## 功能

- 世界地图检索：MapLibre GL，Carto 矢量暗色 / 路网与 Esri 卫星图，无需 API key
- 城市街景：据点实景照片平移缩放、3D 街道图与卫星图切换，并可在 Google 街景中打开该坐标
- 影片库：按城市、类型、年代与经典标记筛选
- 教学中心：分类课程、难度筛选，学习进度保存在 `localStorage`

## 数据

城市、影片与课程都在 `src/data/skate_catalog.json`。影片通过公开 YouTube 链接播放，不在本站托管视频文件。

核对目录中的 YouTube 链接是否仍可播放、标题是否对得上：

```bash
python3 scripts/verify_catalog.py
```

## 本地运行

```bash
npm install
npm run dev
```

构建：

```bash
npm run build
```
