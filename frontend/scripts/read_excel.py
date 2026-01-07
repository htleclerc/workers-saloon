#!/usr/bin/env python3
"""
Script pour lire et extraire le contenu du fichier Excel des instructions
"""
import sys
import os

try:
    import pandas as pd
    import openpyxl
except ImportError:
    print("Installation des dépendances nécessaires...")
    import subprocess
    import sys
    subprocess.check_call([sys.executable, "-m", "pip", "install", "pandas", "openpyxl"])
    import pandas as pd
    import openpyxl

def read_excel(file_path):
    """Lit un fichier Excel et affiche toutes les feuilles"""
    try:
        # Lire toutes les feuilles
        excel_file = pd.ExcelFile(file_path)
        
        print(f"Fichier: {os.path.basename(file_path)}")
        print(f"Nombre de feuilles: {len(excel_file.sheet_names)}")
        print("=" * 80)
        
        for sheet_name in excel_file.sheet_names:
            print(f"\n{'=' * 80}")
            print(f"FEUILLE: {sheet_name}")
            print(f"{'=' * 80}\n")
            
            # Lire la feuille
            df = pd.read_excel(file_path, sheet_name=sheet_name)
            
            # Afficher les informations de base
            print(f"Dimensions: {df.shape[0]} lignes x {df.shape[1]} colonnes\n")
            
            # Afficher toutes les données
            pd.set_option('display.max_rows', None)
            pd.set_option('display.max_columns', None)
            pd.set_option('display.width', None)
            pd.set_option('display.max_colwidth', 100)
            
            print(df.to_string())
            print("\n")
            
            # Afficher aussi en format markdown pour faciliter la lecture
            print("\n--- Format Markdown ---\n")
            print(df.to_markdown())
            print("\n")
            
    except Exception as e:
        print(f"Erreur lors de la lecture du fichier: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    # Chemin du fichier Excel
    excel_path = os.path.join(os.path.dirname(__file__), "..", "docs", "Adorable braids Salon_1  2 -2025.xlsx")
    
    if not os.path.exists(excel_path):
        print(f"Fichier non trouvé: {excel_path}")
        sys.exit(1)
    
    read_excel(excel_path)

