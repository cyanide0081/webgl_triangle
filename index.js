const main = () => {
    const canvas = createCanvas();
    window.addEventListener("resize", resizeCanvas(canvas));

    const gl = canvas.getContext("webgl");
    if (!gl) {
        console.log("WebGL is not supported by your browser!");
        return;
    }


    const brightness = 0.25;
    gl.clearColor(brightness, brightness, brightness, 1);

    const vertexShader = loadShader(gl, gl.VERTEX_SHADER, vertexShaderSource, "vertex_shader");
    const fragmentShader = loadShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource, "fragment_shader");
    const shaderProgram = createShaderProgram(gl, vertexShader, fragmentShader);

    createTriangle(gl, shaderProgram);
    gl.useProgram(shaderProgram);

    const uModelMatrix = gl.getUniformLocation(shaderProgram, "uModelMatrix");
    const uTime = gl.getUniformLocation(shaderProgram, "uTime");
    const position = { x: 0, y: 0, z: 0 };
    const scale = { x: 1, y: 1, z: 1 };
    const rotation = { x: 0, y: 0, z: 0 };

    const animate = (timestamp) => {
        rotation.x += 0.01;    
        rotation.y += 0.01;    
        rotation.z += 0.01;    

        gl.viewport(0.0, 0.0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniformMatrix4fv(uModelMatrix, false, getModelMatrix(position, scale, rotation));
        gl.uniform1f(uTime, false, timestamp * 0.001);
        gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0);
        gl.flush();

        window.requestAnimationFrame(animate);
    };

    animate();
};

const createCanvas = () => {
    const canvas = document.createElement("canvas");  
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    document.body.appendChild(canvas);
    return canvas;
};

const resizeCanvas = canvas => () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
};

const loadShader = (gl, type, source, typestring) => {
    const shader = gl.createShader(type);  

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        alert(`error in ${typestring}: ${gl.getShaderInfoLog(shader)}`)
        return null;
    }

    return shader;
};

const createShaderProgram = (gl, vertexShader, fragmentShader) => {
    const shaderProgram = gl.createProgram();

    gl.attachShader(shaderProgram, vertexShader);  
    gl.attachShader(shaderProgram, fragmentShader);  
    gl.linkProgram(shaderProgram);  

    return shaderProgram;
};

const vertexShaderSource = `
    attribute vec3 position;
    attribute vec3 color;

    uniform mat4 uModelMatrix;
    varying vec3 out_color;
    void main(void) {
        gl_Position = uModelMatrix * vec4(position, 1.0);
        out_color = color;
    }
`;

const fragmentShaderSource = `
    precision mediump float;
    varying vec3 out_color;

    uniform float uTime;

    void main(void) {
        gl_FragColor = vec4(out_color, 1.0);
    }
`;

const createTriangleVertex = gl => {
    const triangleVertex = [
        -0.5, -0.5, -5.0, // bottom left
         0.5, -0.5, -5.0, // bottom right
         0.0,  0.5, -5.0, // top right
    ];
    const triangleVertexBuffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, triangleVertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(triangleVertex), gl.STATIC_DRAW);

    return triangleVertexBuffer;
};

const createTriangleColor = gl => {
    const triangleColor = [
        0.5, 1.0, 1.0,
        1.0, 0.5, 1.0,
        1.0, 1.0, 0.5,
    ];
    const triangleColorBuffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, triangleColorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(triangleColor), gl.STATIC_DRAW);

    return triangleColorBuffer;
};

const createTriangleFaces = gl => {
    const triangleFaces = [0, 1, 2];  
    const triangleFacesBuffer = gl.createBuffer();

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleFacesBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangleFaces), gl.STATIC_DRAW);

    return triangleFacesBuffer;
};

const createTriangle = (gl, shaderProgram) => {
    const position = gl.getAttribLocation(shaderProgram, "position");  
    const triangleVertexBuffer = createTriangleVertex(gl);

    gl.bindBuffer(gl.ARRAY_BUFFER, triangleVertexBuffer);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 4 * 3, 0);
    gl.enableVertexAttribArray(position);

    const color = gl.getAttribLocation(shaderProgram, "color");
    const triangleColorBuffer = createTriangleColor(gl);

    gl.bindBuffer(gl.ARRAY_BUFFER, triangleColorBuffer);
    gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 4 * 3, 0);
    gl.enableVertexAttribArray(color);

    const triangleFacesBuffer = createTriangleFaces(gl);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangleFacesBuffer);
};

const getModelMatrix = (position, scale, rotation) => {
    const modelMatrix = new Matrix4();    

    modelMatrix.rotateX(rotation.x);
    modelMatrix.rotateY(rotation.y);
    modelMatrix.rotateZ(rotation.z);
    modelMatrix.scale(scale.x, scale.y, scale.z);
    modelMatrix.translate(position.x, position.y, position.z);

    return modelMatrix.data;
};

class Matrix4 {
    constructor() {
        this.data = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    }    

    print() {
        let string = ``;
        this.data.forEach((data, index) => {
            string += `${data} `;
            if (index !== 0 && index % 4 === 3) {
                string += `\n`;
            }
        });
        console.log(string);
    }

    set(data) {
        if (data.length !== 16) {
            console.log(`invalid data length ${data.length}`);            
            return;
        }

        this.data = data;
    }

    getRow(index) {
        return this.data.filter((d, i) => index === Math.floor(i / 4));
    }

    getCol(index) {
        return this.data.filter((d, i) => index === i % 4);
    }

    multiply(other) {
        const thisData = this.data;
        const otherData = other.data;

        const data = new Array(16).fill(0).map((d, i) => {
            const rowIndex = Math.floor(i / 4);
            const colIndex = i % 4;

            const row = this.getRow(rowIndex);
            const col = other.getCol(colIndex);

            return row[0] * col[0] +
                row[1] * col[1] +
                row[2] * col[2] +
                row[3] * col[3];
        });

        this.data = data;
    }

    translate(x, y, z) {
        const translationMatrix = new Matrix4();
        translationMatrix.set([
            1, 0, 0 ,0,
            0, 1, 0 ,0,
            0, 0, 1 ,0,
            x, y, z ,1,
        ]);

        this.multiply(translationMatrix);
    }

    scale(x, y, z) {
        const scaleMatrix = new Matrix4();
        scaleMatrix.set([
            x, 0, 0 ,0,
            0, y, 0 ,0,
            0, 0, z ,0,
            0, 0, 0 ,1,
        ]);

        this.multiply(scaleMatrix);
    }

    rotateX(rad) {
        const c = Math.cos(rad);
        const s = Math.sin(rad);

        const rotationMatrix = new Matrix4();
        rotationMatrix.set([
            1, 0, 0, 0,
            0, c, s, 0,
            0, -s, c, 0,
            0, 0, 0, 1,
        ]);

        this.multiply(rotationMatrix);
    }

    rotateY(rad) {
        const c = Math.cos(rad);
        const s = Math.sin(rad);

        const rotationMatrix = new Matrix4();
        rotationMatrix.set([
            c, 0, -s, 0,
            0, 1, 0, 0,
            s, 0, c, 0,
            0, 0, 0, 1,
        ]);

        this.multiply(rotationMatrix);
    }

    rotateZ(rad) {
        const c = Math.cos(rad);
        const s = Math.sin(rad);

        const rotationMatrix = new Matrix4();
        rotationMatrix.set([
            c, s, 0, 0,
            -s, c, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1,
        ]);

        this.multiply(rotationMatrix);
    }
}
 
main();
