import argparse
import os
from openai import OpenAI
from rich.console import Console

def main():
    parser = argparse.ArgumentParser(description="Deepseek CLI Coder")
    parser.add_argument("prompt", type=str, help="The prompt to send to the Deepseek model")
    args = parser.parse_args()

    console = Console()

    api_key = os.environ.get("DEEPSEEK_API_KEY")
    if not api_key:
        console.print("[bold red]Error: DEEPSEEK_API_KEY environment variable not set.[/bold red]")
        return

    with console.status("[bold green]Querying Deepseek API...") as status:
        try:
            client = OpenAI(api_key=api_key, base_url="https://api.deepseek.com/v1")
            response = client.chat.completions.create(
                model="deepseek-coder",
                messages=[
                    {"role": "system", "content": "You are a helpful assistant"},
                    {"role": "user", "content": args.prompt},
                ],
                max_tokens=1024,
                temperature=0.7,
            )

            if response.choices:
                console.print("--- Deepseek Response ---")
                console.print(response.choices[0].message.content)
                console.print("-----------------------")
            else:
                console.print("[bold red]Error: No response from Deepseek API[/bold red]")

        except Exception as e:
            console.print(f"[bold red]Error: {e}[/bold red]")

if __name__ == "__main__":
    main()
