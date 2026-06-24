# FROM node:18.18.2

FROM docker.1ms.run/library/node:18.18.2

# 设置工作目录为 /luckyNode
WORKDIR /luckyNode

# 复制 package.json 和 package-lock.json
COPY package*.json ./

# 安装依赖
RUN npm install

# 复制项目文件
COPY . .

# 暴露内部端口（如果你的应用需要监听端口）
EXPOSE 3000

# 运行应用
CMD ["node", "main.js"]