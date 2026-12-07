# Nosso Pequeno Mundo

Uma aventura romântica em React, TypeScript, Vite e Tailwind CSS, com um vale pixel-art renderizado em Canvas.

## Rodar localmente

```bash
npm install
npm run dev
```

Para validar a versão de produção: `npm run build`.

## Personalizar para vocês

Edite [`src/data/storyData.ts`](./src/data/storyData.ts): nomes dos lugares, perguntas e respostas do quiz, mensagens, textos da carta final, data, instrução do presente, regras dos minijogos e textos da interface ficam centralizados ali. Cada pergunta do quiz tem seu próprio `correctIndex`; atualize-o junto com as opções.

O vale tem quatro regiões exploráveis, com lagoas, bosque, prado florido, cabana e plantação. As áreas e os pontos de interesse são desenhados pelo Canvas em `src/components/world/WorldMap.tsx`.

O quebra-cabeça 2×2 do Jardim já usa `public/images/memoria-jardim.png`. Para trocar a imagem, substitua esse arquivo ou altere `puzzle.imageUrl` em `storyData.ts`. O tabuleiro ajusta a proporção à foto para que a dica e os blocos mostrem o mesmo enquadramento.

Ao entrar na cabana, os quadros usam as quatro imagens `public/images/quadro-lembranca-1.png` a `quadro-lembranca-4.png`. Para adicionar ou personalizar fotos e frases, edite a lista `cabin.photos` em `storyData.ts` e coloque os arquivos correspondentes em `public/images/`.

O progresso dos quatro fragmentos é salvo no `localStorage` do navegador. O botão de recomeçar apaga esse progresso neste aparelho.

## Controles

- Mapa: WASD ou setas no teclado; D-pad na tela pequena. Toque nos pontos de interesse para explorá-los diretamente.
- Interação: aproxime-se de um ponto e use Espaço/Enter, ou toque no botão de ação.
- Arcade: arraste no tabuleiro, use A/D ou setas, ou os controles na tela.
- Áudio: os efeitos sintetizados são gerados com Web Audio API; use o botão de som para silenciar.

Ao abrir o jogo, use **Continuar** para retomar o progresso salvo ou **Começar Aventura** para entrar no vale.
