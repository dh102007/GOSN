// 필요한 Matter.js 모듈 선언
var Engine = Matter.Engine,
    Render = Matter.Render,
    Runner = Matter.Runner,
    World = Matter.World,
    Bodies = Matter.Bodies,
    Body = Matter.Body,
    Events = Matter.Events,
    Composite = Matter.Composite,
    Mouse = Matter.Mouse;

// 행성 데이터
Matter.use("matter-attractors");
const PLANETS = [
    {
        name: "0",
        radius: 20,
        img: "./img/0.png",
    },
    {
        name: "1",
        radius: 40,
        img: "./img/1.png",
    },
    {
        name: "2",
        radius: 60,
        img: "./img/2.png",
    },
    {
        name: "3",
        radius: 60,
        img: "./img/3.png",
    },
    {
        name: "4",
        radius: 60,
        img: "./img/4.png",
    },
];

// 엔진, 월드 선언
const engine = Engine.create();
const world = engine.world;

// 엔진 중력 설정
engine.gravity.scale = 0;

// 렌더 선언
const render = Render.create({
    element: document.body,
    engine: engine,
    options: {
        width: 1000,
        height: 600,
        wireframes: false,
        background: "#000",
    },
});

// 실행
Render.run(render);
Runner.run(engine);

const centerGravity = Bodies.circle(700, 300, 30, {
    isStatic: true,
    render: {
        fillStyle: "transparent",
        strokeStyle: "white",
        lineWidth: 3,
    },
    plugin: {
        attractors: [
            function (bodyA, bodyB) {
                return {
                    x: (bodyA.position.x - bodyB.position.x) * 0.00005,
                    y: (bodyA.position.y - bodyB.position.y) * 0.00005,
                };
            },
        ],
    },
});

// 죽는 원 생성
const deadCircle = Bodies.circle(700, 300, 300, {
    name: "deadCircle",
    isStatic: true,
    isSensor: true,
    render: {
        fillStyle: "transparent",
        strokeStyle: "red",
        lineWidth: 1,
    },
});

World.add(world, [centerGravity, deadCircle]);

let mouse = Mouse.create(render.canvas);

let shootingPlanet;
let isDragging = false;
let isShooting = false;
let mousePosition = null;

const createPlanet = () => {
    // 0번과 1번 행성만 생성하도록 변경
    const availablePlanets = PLANETS.slice(0, 2);
    const index = Math.floor(Math.random() * availablePlanets.length);
    const planet = availablePlanets[index];

    shootingPlanet = Bodies.circle(200, 300, planet.radius, {
        isStatic: true,
        render: {
            sprite: { texture: planet.img },
        },
        index: index,
    });

    World.add(world, shootingPlanet);
};

window.addEventListener("mousedown", (event) => {
    if (isShooting) {
        return;
    }

    mousePosition = {
        x: event.clientX,
        y: event.clientY,
    };

    if (shootingPlanet) {
        const distanceToPlanet = Math.sqrt(
            (mousePosition.x - shootingPlanet.position.x) ** 2 + (mousePosition.y - shootingPlanet.position.y) ** 2
        );

        if (distanceToPlanet <= shootingPlanet.circleRadius) {
            isDragging = true;
        }
    }
});

window.addEventListener("mousemove", (event) => {
    if (isDragging) {
        const newPosition = {
            x: event.clientX,
            y: event.clientY,
        };

        Body.setPosition(shootingPlanet, {
            x: newPosition.x,
            y: newPosition.y,
        });
    }
});

window.addEventListener("mouseup", (event) => {
    if (isDragging) {
        const releasePosition = {
            x: mouse.position.x,
            y: mouse.position.y,
        };

        const forceDirection = {
            x: 200 - releasePosition.x,
            y: 300 - releasePosition.y,
        };

        Body.applyForce(shootingPlanet, shootingPlanet.position, {
            x: forceDirection.x * 0.00005,
            y: forceDirection.y * 0.00005,
        });

        // 발사되도록 고정 풀기 (수정된 부분)
        Body.setStatic(shootingPlanet, false);

        isDragging = false;
        isShooting = true;

        // 발사 후 새로운 행성 생성 (추가된 부분)
        setTimeout(() => {
            createPlanet();
            isShooting = false;
        }, 1000); // 1초 후 새로운 행성 생성
    }
});

// 충돌 감지 이벤트
Events.on(engine, "collisionStart", (event) => {
    event.pairs.forEach((pair) => {
        const bodyA = pair.bodyA;
        const bodyB = pair.bodyB;

        // 같은 종류의 행성끼리 충돌했는지 확인
        if (bodyA.index !== undefined && bodyB.index !== undefined && bodyA.index === bodyB.index) {
            const index = bodyA.index;

            // 마지막 행성과 합쳐지는 경우 다음 행성이 없으므로 함수 종료
            if (index >= PLANETS.length - 1) {
                return;
            }

            // 충돌한 두 행성 제거
            World.remove(world, [bodyA, bodyB]);

            // 다음 단계 행성 생성
            const newPlanet = PLANETS[index + 1];
            const newBody = Bodies.circle(
                pair.collision.supports[0].x, // 충돌 지점의 x 좌표
                pair.collision.supports[0].y, // 충돌 지점의 y 좌표
                newPlanet.radius,
                {
                    // 새로 생성된 행성에도 인덱스 부여
                    index: index + 1,
                    render: {
                        sprite: { texture: newPlanet.img },
                    },
                }
            );

            World.add(world, newBody);
        }
    });
});

createPlanet();
