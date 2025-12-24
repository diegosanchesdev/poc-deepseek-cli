# Use an official Node.js runtime as a parent image
FROM node:14-slim

# Set the working directory to /app
WORKDIR /app

# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

# Install any needed packages specified in package.json
RUN npm install

# Copy the rest of the application code to the working directory
COPY . .

# Define environment variable
ENV DEEPSEEK_API_KEY YOUR_API_KEY

# Run main.js when the container launches
CMD ["node", "main.js"]
